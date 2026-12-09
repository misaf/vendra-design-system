// Browser lifecycle for storefront pages: document updates, focus and announcements.
import React from 'react';
import {vfBrandHead} from '../store/brand.js';
import {vfLocale} from '../store/store-config.js';
import {VF_NAV} from '../../platform/browser/page-focus.js';
import {vfPageHead} from './page-metadata.js';
import {VF_SEO} from './seo.js';
import {vfTenant} from '../../platform/tenant/tenant.js';

/** @type {React.Context<{restore?: () => void, viewed: {current: boolean}} | null>} */
export const PageSessionContext = React.createContext(null);

export function usePageSession() {
  const session = React.useContext(PageSessionContext);
  const restore = session?.restore;
  React.useEffect(() => restore?.(), [restore]);
  return session;
}

export function useStorefrontPage(props, view, pageHead) {
  const [announcement, setAnnouncement] = React.useState('');
  useStorefrontPageLifecycle(props, view, pageHead, props.store?.announce || setAnnouncement);
  return announcement;
}

export function useStorefrontPageLifecycle(props, view, pageHead, announce) {
  const previousHeading = React.useRef(null);
  const standaloneViewed = React.useRef(false);
  const viewed = usePageSession()?.viewed ?? standaloneViewed;

  // Metadata and focus wait for the latest committed DOM.
  React.useEffect(() => {
    const timer = setTimeout(() => {
      syncPage(props, view, pageHead, previousHeading, viewed, announce);
    }, 40);
    return () => clearTimeout(timer);
  });
}

function syncPage(props, view, pageHead, previousHeading, viewed, announce) {
  // Language and direction never wait for a heading (loading states have none).
  const locale = vfLocale(props.lang, props.localeSettings);
  const lang = locale.code;
  document.documentElement.lang = lang;
  document.documentElement.dir = locale.dir;
  document.documentElement.dataset.lang = lang;
  const h = /** @type {HTMLElement} */ (document.querySelector('main h1'));
  const tenant = props.live ? props.tenant : vfTenant(props.tenant);
  if (!props.live && !props.updateHead) vfBrandHead(tenant, lang);
  if (!h) return;
  const title = h.innerText.replace(/\s+/g, ' ').trim();
  const identity = title + lang + tenant;
  // The head follows the route, not only the heading: a shop whose filters change keeps its h1
  // but gains or loses noindex, its canonical and its alternates. syncHead only writes changes.
  if (!props.live) {
    const head = vfPageHead(props, view, title, pageHead);
    if (props.updateHead) props.updateHead(head);
    else VF_SEO.syncHead(head);
  }
  if (identity === previousHeading.current) return;
  previousHeading.current = identity;
  // On the first view of a document, leave focus at the top so Tab reaches the
  // skip link and header; the browser already reads the new page. Only later
  // views (in-site navigation, a replaced h1) move focus and announce.
  if (viewed.current) {
    // Keep an explicitly focused field or recovery control (e.g. Undo after the last bag item
    // disappears). The changed heading is still announced and its SEO is updated.
    VF_NAV.focusHeading({preserveFocus: true});
    announce(title);
  }
  viewed.current = true;
}
