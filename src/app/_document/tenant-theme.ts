import {useLayoutEffect} from 'react';
import {base} from './browser-runtime';

export const tenantThemeBase = base + '/apps/storefront/design-system/tokens/tenants/';

export function useTenantTheme(tenant: string, configuredTenant: string, ready: boolean) {
  useLayoutEffect(() => {
    if (!ready) return;

    const root = document.documentElement;
    if (tenant === configuredTenant) {
      root.removeAttribute('data-vf-tenant-loading');
      return;
    }

    // The configured stylesheet belongs to the document. Temporarily disable it while previewing
    // another tenant, then restore it when the preview ends.
    const configured = document.querySelector<HTMLLinkElement>('#vf-configured-tenant-css');
    if (configured) configured.disabled = true;
    if (tenant === 'default') {
      root.removeAttribute('data-vf-tenant-loading');
      return () => {
        if (configured) configured.disabled = false;
      };
    }

    root.setAttribute('data-vf-tenant-loading', 'loading');
    const link = document.createElement('link');
    link.id = 'vf-tenant-css';
    link.rel = 'stylesheet';
    link.href = tenantThemeBase + tenant + '.css';
    const reveal = () => {
      clearTimeout(timer);
      root.removeAttribute('data-vf-tenant-loading');
    };
    const timer = window.setTimeout(reveal, 2000);
    link.onload = reveal;
    link.onerror = () => {
      reveal();
      console.error('No tenant theme at ' + link.href);
    };
    document.head.appendChild(link);

    return () => {
      reveal();
      link.onload = null;
      link.onerror = null;
      link.remove();
      if (configured) configured.disabled = false;
    };
  }, [tenant, configuredTenant, ready]);
}
