import {VF_STORE, vfDefaultLanguage} from './src/storefront/store/store-config.js';

const basePath = process.env.VF_BASE_PATH || '';

export default function config() {
  const demo = process.env.VF_NEXT_EXPORT === '1';
  const standalone = !demo && process.env.VF_NEXT_STANDALONE === '1';
  if (demo && VF_STORE.apiBase.trim())
    throw new Error(
      'Set VF_API_BASE on the server deployment. The demo requires an empty VF_STORE.apiBase.'
    );
  return {
    ...(demo ? {output: 'export', distDir: '.generated/export'} : {}),
    ...(standalone ? {output: 'standalone'} : {}),
    // Next.js references the current build's route validators through next-env.d.ts.
    experimental: {
      strictRouteTypes: true,
      // Next builds both modes in .next. Keep demo exports from reusing server build cache.
      ...(demo ? {turbopackFileSystemCacheForBuild: false} : {})
    },
    // The media route reads a tenant and request query at runtime. The Pages export has no proxy.
    ...(!demo ? {pageExtensions: ['live.ts', 'tsx', 'ts', 'jsx', 'js']} : {}),
    agentRules: false,
    // Some storefront hooks read a mutable page object. Opt in where props drive rendering.
    reactCompiler: {compilationMode: 'annotation'},
    basePath,
    trailingSlash: true,
    poweredByHeader: false,
    env: {
      NEXT_PUBLIC_VF_BASE_PATH: basePath,
      NEXT_PUBLIC_VF_STOREFRONT_LOCALES: VF_STORE.languages.join(','),
      NEXT_PUBLIC_VF_STOREFRONT_DEFAULT_LOCALE: vfDefaultLanguage(),
      NEXT_PUBLIC_VF_RENDER_TIME: process.env.VF_RENDER_TIME || String(Date.now()),
      NEXT_PUBLIC_VF_NEXT_EXPORT: String(demo)
    }
  };
}
