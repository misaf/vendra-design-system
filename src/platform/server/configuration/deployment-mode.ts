type DeploymentMode = {kind: 'demo'} | {kind: 'laravel'; apiBase: string};

/** Legacy servers with an API base are live; explicit live deployments fail closed. */
export function deploymentMode({
  exported,
  mode,
  apiBase,
  legacyApiBase,
  origin,
  liveHint = false
}: {
  exported: boolean;
  mode?: string;
  apiBase?: string;
  legacyApiBase?: string;
  origin?: string;
  liveHint?: boolean;
}): DeploymentMode {
  if (exported) return {kind: 'demo'};
  const base = apiBase?.trim() || legacyApiBase?.trim();
  if (mode === 'demo' && !base) return {kind: 'demo'};
  if (!mode && !base && !origin?.trim() && !liveHint) return {kind: 'demo'};
  if (mode && mode !== 'laravel' && mode !== 'demo')
    throw new Error('Invalid storefront deployment mode');
  if (mode === 'demo' || !base || !origin?.trim())
    throw new Error('Invalid Laravel storefront deployment configuration');
  let backend: URL;
  let storefront: URL;
  try {
    backend = new URL(base);
    storefront = new URL(origin);
  } catch {
    throw new Error('Invalid Laravel storefront deployment URL');
  }
  for (const url of [backend, storefront]) {
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      throw new Error('Invalid Laravel storefront deployment URL');
  }
  return {kind: 'laravel', apiBase: base};
}
