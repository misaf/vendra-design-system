// Runtime import checks. Paths and diagnostics are repo-relative, with / separators.
import fs from 'node:fs';
import path from 'node:path';
import {parseSync} from 'rolldown/experimental';
import {uiFolder} from './paths.mjs';

// Source ownership and its allowed dependencies.
const platform = 'src/platform/browser/';
const platformCore = new Set([platform + 'environment.js']);
const storefront = 'src/storefront/';
const shell = storefront + 'shell/';
const laravel = 'src/platform/server/laravel/';
const isResourceDecoder = file =>
  /^src\/storefront\/(catalog|cart|checkout|content|customer|orders)\/laravel\/[^/]+\.js$/.test(
    file
  );
const isServerResourceDecoder = file =>
  /^src\/storefront\/(catalog|cart|delivery|orders)\/laravel\/[^/]+-resource\.mjs$/.test(file);
const gallery = uiFolder + '/gallery/';
const cardCompatibility = gallery + 'card-runtime.js';
const isReusableUi = file => file.startsWith(uiFolder + '/') && !file.startsWith(gallery);
const isStorefrontUi = file => file.startsWith(shell + 'components/');
const isPresentational = file =>
  file.startsWith(storefront) &&
  (isStorefrontUi(file)
    ? file.slice((shell + 'components/').length).includes('/')
    : file.includes('/components/'));
const isUiHelper = file => file.startsWith(shell + 'ui/');
const isDomain = file =>
  file === shell + 'shell.js' ||
  file === shell + 'shell-contract.ts' ||
  file === shell + 'navigation-settings.ts' ||
  file === shell + 'public-shell-configuration.ts' ||
  file === storefront + 'store/configuration-validation.ts' ||
  file === storefront + 'store/profile-presentation.ts' ||
  file === storefront + 'store/configuration-contract.ts' ||
  isResourceDecoder(file) ||
  (file.startsWith(storefront) &&
    !file.startsWith(shell) &&
    /^[^/]+\/(?!use[A-Z])[^/]+\.js$/.test(file.slice(storefront.length)));
const isService = file =>
  (file.startsWith(platform) && !platformCore.has(file)) ||
  file.startsWith('src/platform/tenant/') ||
  file === shell + 'sample-shell-configuration.ts' ||
  (file.startsWith(shell) && /^[^/]+\.js$/.test(file.slice(shell.length)) && !isDomain(file));

function appDependencyViolation(source, target, local) {
  if (isReusableUi(source)) {
    const allowed = local
      ? isReusableUi(target)
      : [
          'react',
          'react-dom',
          'react-aria-components',
          '@internationalized/date',
          'tailwind-variants/lite'
        ].includes(target);
    return allowed ? null : `${source}: forbidden reusable UI dependency ${target}`;
  }
  if (source.startsWith(storefront) && local && target.startsWith('src/app/'))
    return `${source}: storefront feature imports a route module: ${target}`;
  if (
    source.startsWith(laravel) &&
    local &&
    !target.startsWith(laravel) &&
    target !== 'src/platform/server/laravel-http.ts' &&
    !isResourceDecoder(target) &&
    !isServerResourceDecoder(target) &&
    target !== storefront + 'cart/review.js' &&
    source !== laravel + 'for-storefront.ts'
  )
    return `${source}: Laravel adapter imports outside ${laravel.slice(0, -1)}: ${target}`;
  if (isPresentational(source) || isUiHelper(source)) {
    const allowed = local
      ? isReusableUi(target) ||
        isUiHelper(target) ||
        (isPresentational(source) ? isPresentational(target) : isDomain(target))
      : target === 'react' || (isUiHelper(source) && target === 'qrcode-generator');
    return allowed ? null : `${source}: forbidden UI dependency ${target}`;
  }
  if (platformCore.has(source))
    return local && platformCore.has(target)
      ? null
      : `${source}: forbidden platform dependency ${target}`;
  if (isDomain(source) || isService(source)) {
    const service = isService(source);
    const allowed = local
      ? isDomain(target) ||
        platformCore.has(target) ||
        (service && isService(target)) ||
        target.startsWith(uiFolder + '/utils/') ||
        target.startsWith('.generated/')
      : service &&
        (['react', 'react-aria-components'].includes(target) ||
          (source === platform + 'integrations/leaflet.js' && target === 'leaflet'));
    return allowed
      ? null
      : `${source}: forbidden ${service ? 'services' : 'domain'} dependency ${target}`;
  }
  return null;
}

// Only the gallery compatibility layer sets design-system globals for its demonstration pages.
const globalObjects = ['window', 'globalThis', 'self'];
const forbiddenGlobal = name => /^(VF_|AG_)/.test(name) || name === 'VendraDesignSystem';
function globalAccess(node) {
  if (!/MemberExpression$/.test(node.type)) return null;
  const object = node.object;
  if (object?.type !== 'Identifier' || !globalObjects.includes(object.name)) return null;
  const property = node.property;
  const name =
    !node.computed && property?.type === 'Identifier'
      ? property.name
      : typeof property?.value === 'string'
        ? property.value
        : property?.type === 'Literal' && typeof property.value === 'string'
          ? property.value
          : null;
  return name && forbiddenGlobal(name) ? object.name + '.' + name : null;
}

function walk(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory, {withFileTypes: true})
    .filter(entry => entry.name !== 'node_modules')
    .flatMap(entry => {
      const file = path.join(directory, entry.name);
      return entry.isDirectory() ? walk(file) : [file];
    });
}

const moduleExtensions = ['.js', '.jsx', '.mjs', '.ts', '.tsx', '.mts'];
const isRuntimeModule = file =>
  moduleExtensions.some(extension => file.endsWith(extension)) &&
  !/\.(?:fixture|spec|test|d)\.[^.]+$/.test(file);

function runtimeSources(root) {
  return walk(path.join(root, 'src'))
    .map(file => path.relative(root, file).split(path.sep).join('/'))
    .filter(file => !file.startsWith(gallery))
    .filter(file => isRuntimeModule(file) || (isReusableUi(file) && file.endsWith('.d.ts')))
    .sort();
}

function localDependency(source, specifier) {
  if (specifier.startsWith('.'))
    return path.posix.normalize(path.posix.join(path.posix.dirname(source), specifier));
  if (specifier.startsWith('@storefront/'))
    return path.posix.normalize(specifier.slice('@storefront/'.length));
  return null;
}

function visit(node, callback) {
  if (!node || typeof node !== 'object') return;
  if (node.type) callback(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(child => visit(child, callback));
    else if (value && typeof value === 'object') visit(value, callback);
  }
}

function isRuntimeImport(node) {
  if (node.type === 'TSImportType' || node.importKind === 'type' || node.exportKind === 'type')
    return false;
  return (
    !node.specifiers?.length ||
    node.specifiers.some(
      specifier => specifier.importKind !== 'type' && specifier.exportKind !== 'type'
    )
  );
}

function pathToRestrictedModule(graph, source, restricted) {
  const paths = [[source]];
  const seen = new Set([source]);
  for (const chain of paths) {
    const file = chain.at(-1);
    if (restricted(file)) return chain.join(' -> ');
    for (const dependency of graph.get(file)) {
      if (seen.has(dependency)) continue;
      seen.add(dependency);
      paths.push([...chain, dependency]);
    }
  }
  return null;
}

function providerIdentityTest(node) {
  if (!node) return false;
  switch (node.type) {
    case 'Identifier':
      return node.name === 'live';
    case 'MemberExpression':
      return node.property?.name === 'live' || node.property?.value === 'live';
    case 'CallExpression':
      return node.callee?.name === 'vfLiveStore';
    case 'UnaryExpression':
      return node.operator === '!' && providerIdentityTest(node.argument);
    case 'LogicalExpression':
      return providerIdentityTest(node.left) || providerIdentityTest(node.right);
    case 'BinaryExpression':
      return (
        ['===', '!==', '==', '!='].includes(node.operator) &&
        [node.left, node.right].some(
          value => value?.type === 'Literal' && ['demo', 'laravel'].includes(value.value)
        )
      );
    default:
      return false;
  }
}

function isFeaturePresentation(file) {
  return (
    file.startsWith(storefront) &&
    (isPresentational(file) ||
      /(?:View|Screen)\.[jt]sx?$/.test(file) ||
      /\/use[A-Z][^/]*\.[jt]sx?$/.test(file) ||
      file === shell + 'navigation.js' ||
      file === shell + 'components/Shell.jsx')
  );
}

function checkDependencies(root) {
  const files = runtimeSources(root);
  const graph = new Map(files.map(file => [file, new Set()]));
  const browserEntries = new Set();
  const serverOnlyModules = new Set();
  const violations = [];
  const providerBranches = [];
  const baselineFile = path.join(root, 'tools/provider-identity-baseline.json');
  const baseline = fs.existsSync(baselineFile)
    ? JSON.parse(fs.readFileSync(baselineFile, 'utf8'))
    : {};
  const branchCounts = new Map();
  for (const [source] of graph) {
    if (/^src\/storefront\/[^/]+\.[^.]+$/.test(source))
      violations.push(source + ': storefront module outside a capability folder');
    const code = fs.readFileSync(path.join(root, source), 'utf8');
    const {program, errors} = parseSync(source, code);
    if (errors.length) {
      violations.push(...errors.map(error => `${source}: parse error: ${error.message}`));
      continue;
    }
    if (source.startsWith(platform) || program.body.some(node => node.directive === 'use client'))
      browserEntries.add(source);
    if (source.startsWith('src/platform/server/') || isServerResourceDecoder(source))
      serverOnlyModules.add(source);
    visit(program, node => {
      const condition = ['IfStatement', 'ConditionalExpression'].includes(node.type)
        ? node.test
        : node.type === 'LogicalExpression'
          ? node.left
          : null;
      if (isFeaturePresentation(source) && condition && providerIdentityTest(condition)) {
        const expression = code.slice(condition.start, condition.end).replace(/\s+/g, ' ');
        const key = source + ': ' + expression;
        const count = (branchCounts.get(key) ?? 0) + 1;
        branchCounts.set(key, count);
        providerBranches.push(key);
        if (count > (baseline[key] ?? 0))
          violations.push('New provider-identity presentation branch: ' + key);
      }
      const global = source !== cardCompatibility && globalAccess(node);
      if (global)
        violations.push(`${source}: reads or sets the global ${global}; import it instead`);
      const reference =
        node.type === 'TSImportType'
          ? node.source
          : node.type === 'CallExpression' && node.callee?.name === 'require'
            ? node.arguments[0]
            : node.type === 'TSExternalModuleReference'
              ? node.expression
              : [
                    'ImportDeclaration',
                    'ExportNamedDeclaration',
                    'ExportAllDeclaration',
                    'ImportExpression'
                  ].includes(node.type)
                ? node.source
                : null;
      if (!reference) return;
      const specifier = reference.value;
      const runtimeImport = isRuntimeImport(node);
      if (specifier === 'server-only' && runtimeImport) serverOnlyModules.add(source);
      if (typeof specifier !== 'string') {
        if (
          isReusableUi(source) ||
          isStorefrontUi(source) ||
          isPresentational(source) ||
          isDomain(source) ||
          isService(source) ||
          isUiHelper(source) ||
          platformCore.has(source)
        )
          violations.push(`${source}: computed import cannot be checked in UI code`);
        return;
      }
      const base = localDependency(source, specifier);
      let target = specifier;
      if (base !== null) {
        if (base === '..' || base.startsWith('../')) {
          violations.push(`${source}: dependency outside repository ${base}`);
          return;
        }
        const candidates = [
          base,
          ...moduleExtensions.flatMap(ext => [base + ext, base + '/index' + ext]),
          ...(base.endsWith('.js') ? [base.slice(0, -3) + '.d.ts'] : [])
        ];
        target = candidates.find(candidate => {
          const file = path.join(root, candidate);
          return fs.existsSync(file) && fs.statSync(file).isFile();
        });
        if (!target) {
          violations.push(`${source}: missing relative dependency ${specifier}`);
          return;
        }
        if (isRuntimeModule(target)) {
          if (!graph.has(target)) {
            graph.set(target, new Set());
            files.push(target);
          }
          if (runtimeImport) graph.get(source).add(target);
        }
      }
      const violation = appDependencyViolation(source, target, base !== null);
      if (violation) violations.push(violation);
    });
  }
  for (const source of browserEntries) {
    const chain = pathToRestrictedModule(graph, source, file => serverOnlyModules.has(file));
    if (chain) violations.push(`Browser code reaches a server-only module: ${chain}`);
  }
  for (const source of files.filter(file => file.startsWith(storefront))) {
    const chain = pathToRestrictedModule(graph, source, file => file.startsWith('src/demo/'));
    if (chain) violations.push(`Storefront feature reaches a demo module: ${chain}`);
  }
  for (const source of files.filter(
    file =>
      file.startsWith(laravel) ||
      file.includes('/laravel/') ||
      file.endsWith('/laravel-provider.ts')
  )) {
    const chain = pathToRestrictedModule(graph, source, file => file.startsWith('src/demo/'));
    if (chain) violations.push(`Laravel adapter reaches a demo module: ${chain}`);
  }
  for (const [key, count] of Object.entries(baseline)) {
    if ((branchCounts.get(key) ?? 0) < count)
      violations.push('Remove obsolete provider-identity baseline entry: ' + key);
  }
  // A gray vertex is still on the current path; a black one is already fully checked.
  const colors = new Map();
  const stack = [];
  function visitDependencies(source) {
    if (colors.get(source) === 'gray') {
      violations.push(
        `Import cycle: ${[...stack.slice(stack.indexOf(source)), source].join(' -> ')}`
      );
      return;
    }
    if (colors.get(source) === 'black') return;
    colors.set(source, 'gray');
    stack.push(source);
    for (const target of graph.get(source)) visitDependencies(target);
    stack.pop();
    colors.set(source, 'black');
  }
  for (const file of files) visitDependencies(file);
  return {files, violations: [...new Set(violations)], providerBranches};
}

export {checkDependencies};
