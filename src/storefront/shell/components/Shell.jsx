// The storefront shell around every page: header, mobile menu, footer, consent and tab bar; `bare`
// keeps only the provider, skip link and notices.
import React from 'react';
import {useShellConsent} from '../consent.js';
import {vfBrandUrl} from '../../store/brand.js';
import {BottomTabBar} from '../../../design-system/components/BottomTabBar/BottomTabBar.jsx';
import {LiveRegion} from '../../../design-system/components/LiveRegion/LiveRegion.jsx';
import {OfflineNotice} from '../../../design-system/components/OfflineNotice/OfflineNotice.jsx';
import {SkipLink} from '../../../design-system/components/SkipLink/SkipLink.jsx';
import {VendraProvider} from '../../../design-system/components/VendraProvider/VendraProvider.jsx';
import {asList} from '../ui/as-list.js';
import {StorefrontLayout} from './StorefrontLayout/StorefrontLayout.jsx';
import {StorefrontBottomBar} from './StorefrontBottomBar/StorefrontBottomBar.jsx';
import {StorefrontAnnouncement} from './StorefrontAnnouncement/StorefrontAnnouncement.jsx';
import {StorefrontCheckoutFooter} from './StorefrontCheckoutFooter/StorefrontCheckoutFooter.jsx';
import {StorefrontCheckoutHeader} from './StorefrontCheckoutHeader/StorefrontCheckoutHeader.jsx';
import {StorefrontConsent} from './StorefrontConsent/StorefrontConsent.jsx';
import {StorefrontFooter} from './StorefrontFooter/StorefrontFooter.jsx';
import {StorefrontMenu} from './StorefrontMenu/StorefrontMenu.jsx';
import {StorefrontHeader} from './StorefrontHeader/StorefrontHeader.jsx';
import {useVfDensity, useVfRemoteNavigation} from '../../../platform/browser/tv.js';
import {useStorefrontAnalytics} from '../../session/useStorefrontAnalytics.js';
import {vfLocale} from '../../store/store-config.js';
import {useLiveBagCount} from '../../cart/LiveBagCount';
import {vfBagBadge} from '../navigation.js';

const announcementStorageKey = 'vf-announcement-closed';

function readDismissedAnnouncement() {
  try {
    return sessionStorage.getItem(announcementStorageKey);
  } catch {
    return null;
  }
}

// Read the tab's dismissal after hydration. The Shell handles dismissals made on this page.
const subscribeToDismissedAnnouncement = () => () => {};
const getInitialDismissedAnnouncement = () => null;

export function Shell({v, content, sticky, bare = false, quiet = false, enclosedCheckout = null}) {
  const track = useStorefrontAnalytics();
  const reportComponentEvent = ({event, ...params}) => track?.event(event, params);
  const consent = useShellConsent(track);
  const enclosed = !!enclosedCheckout;
  const liveBagCount = useLiveBagCount();
  const bag = v.live && v.href?.bag ? vfBagBadge(liveBagCount, v.shellText, v.n) : v;
  const tabs =
    v.live && bag.bagCount
      ? v.tabs.map(tab => (tab.id === 'bag' ? {...tab, count: bag.bagCount} : tab))
      : v.tabs;
  const brandAssets = {...v.brandAssets};
  for (const key of ['logo', 'logoMark', 'logoOnDark']) {
    if (brandAssets[key])
      brandAssets[key] = {...brandAssets[key], src: vfBrandUrl(brandAssets[key].src)};
  }
  // --vf-top-bar / --vf-bottom-bar: the heights of the sticky header and of the sticky bars at the
  // bottom of the screen, so fixed layers (toasts) sit above them and the page scrolls a focused or
  // linked element clear of them (scroll-padding in shell.css; WCAG 2.4.11).
  React.useEffect(() => {
    const height = element => /** @type {HTMLElement} */ (element).offsetHeight;
    const isSticky = element => getComputedStyle(element).position === 'sticky';
    const headers = [...document.querySelectorAll('.vf-shell-header')];
    const bars = [...document.querySelectorAll('.vf-shell-bottom-bar')];
    // Sticky side panels stick only while they fit between the header and the bottom bars.
    const panels = [...document.querySelectorAll('.vf-sticky-panel')];
    const update = () => {
      const root = document.documentElement.style;
      const bottom = bars.filter(isSticky).reduce((sum, bar) => sum + height(bar), 0);
      root.setProperty('--vf-top-bar', Math.max(0, ...headers.filter(isSticky).map(height)) + 'px');
      root.setProperty('--vf-bottom-bar', bottom + 'px');
      // 6rem: the panels' sticky top (page-layouts.css), plus a little room above the bars.
      const room = innerHeight - 6 * 16 - bottom - 16;
      panels.forEach(panel => panel.toggleAttribute('data-vf-fits', height(panel) <= room));
    };
    const observer = new ResizeObserver(update);
    [...headers, ...bars, ...panels].forEach(element => observer.observe(element));
    window.addEventListener('resize', update);
    update();
    // The browser doesn't scroll an element that is already in the viewport, even when it sits under
    // a sticky bar: after it has focused one, nudge the page so the element (or the label a visually
    // hidden input belongs to) is clear of the bars.
    const clear = event => {
      const element = /** @type {HTMLElement} */ (event.target);
      const chrome = '.vf-shell-header, .vf-shell-bottom-bar, .vf-shell-consent-bar';
      if (!element.getBoundingClientRect || element.closest(chrome)) return;
      requestAnimationFrame(() => {
        // Fragment navigation may have moved focus before this frame; keep its native scroll.
        if (document.activeElement !== element) return;
        const shown = element.offsetHeight > 2 ? element : element.closest('label') || element;
        const box = shown.getBoundingClientRect();
        const visible = list => list.filter(bar => isSticky(bar) && height(bar) > 0);
        const top = Math.max(0, ...visible(headers).map(bar => bar.getBoundingClientRect().bottom));
        const bottom = Math.min(
          innerHeight,
          ...visible(bars).map(bar => bar.getBoundingClientRect().top)
        );
        const gap = 8;
        if (box.top < top) window.scrollBy(0, box.top - top - gap);
        else if (box.bottom > bottom && box.height < bottom - top)
          window.scrollBy(0, box.bottom - bottom + gap);
      });
    };
    document.addEventListener('focusin', clear);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
      document.removeEventListener('focusin', clear);
    };
  });
  // The menu drawer belongs to the compact header: an open one closes when the window widens to
  // the desktop header (1024px), e.g. a tablet turned to landscape.
  const [menuOpen, setMenuOpen] = React.useState(false);
  React.useEffect(() => {
    if (!menuOpen) return;
    const wide = window.matchMedia('(width >= 1024px)');
    const change = () => {
      if (wide.matches) setMenuOpen(false);
    };
    wide.addEventListener('change', change);
    change();
    return () => wide.removeEventListener('change', change);
  }, [menuOpen]);
  const [dismissedAnnouncement, setDismissedAnnouncement] = React.useState(null);
  const storedDismissal = React.useSyncExternalStore(
    subscribeToDismissedAnnouncement,
    readDismissedAnnouncement,
    getInitialDismissedAnnouncement
  );
  const announcementDismissed =
    v.announcementKey != null &&
    (v.announcementKey === dismissedAnnouncement || v.announcementKey === storedDismissal);
  const dismissAnnouncement = () => {
    setDismissedAnnouncement(v.announcementKey);
    // Keyed by the message, so a new announcement shows again.
    try {
      sessionStorage.setItem(announcementStorageKey, v.announcementKey);
    } catch {}
  };
  // TV mode (docs/STOREFRONT.md): the density for the overlays, and the remote's arrow keys. The
  // presentation sets its own density and handles its own keys.
  const density = useVfDensity();
  useVfRemoteNavigation(!bare && density === 'tv');
  // A bare page (the counter presentation) fills the screen on its own: the skip link and notices
  // stay, but none of the header, menu, footer, consent or tab bar.
  if (bare)
    return (
      <VendraProvider locale={vfLocale(v.lang).tag} onEvent={reportComponentEvent}>
        <div
          className="vf-shell-bare tw:min-h-screen tw:font-body"
          data-tenant={v.tenant}
          lang={v.lang}
          dir={v.dir}
          data-lang={v.lang}
        >
          <SkipLink href="#main" onClick={v.skipGo}>
            <>{v.shellText?.skip}</>
          </SkipLink>
          {v.standalone ? (
            <LiveRegion>
              <>{v.vfAnnouncement}</>
            </LiveRegion>
          ) : null}
          {quiet ? null : <OfflineNotice />}
          {content}
        </div>
      </VendraProvider>
    );
  return (
    // The page's language for the components' built-in wording and React Aria's formats.
    <VendraProvider locale={vfLocale(v.lang).tag} onEvent={reportComponentEvent} density={density}>
      <StorefrontLayout
        tenant={v.tenant}
        lang={v.lang}
        dir={v.dir}
        skipLink={
          <SkipLink href="#main" onClick={v.skipGo}>
            <>{v.shellText?.skip}</>
          </SkipLink>
        }
        liveRegion={
          v.standalone ? (
            <>
              <LiveRegion>
                <>{v.vfAnnouncement}</>
              </LiveRegion>
            </>
          ) : null
        }
        announcement={
          !enclosed &&
          !announcementDismissed && (
            <StorefrontAnnouncement
              label={v.shellText?.news}
              closeLabel={v.shellText?.dismissNews}
              onClose={dismissAnnouncement}
              text={v.announcement}
              phoneText={v.announcementPhone}
              link={v.announcementLink}
            />
          )
        }
        header={
          enclosed ? (
            <StorefrontCheckoutHeader
              brand={brandAssets.logo?.alt?.[v.lang] || v.shellText?.brand}
              logo={brandAssets.logo}
              homeHref={v.href?.home}
              back={enclosedCheckout.back}
              help={v.checkoutHelp}
              leave={enclosedCheckout.confirmLeave ? v.shellText?.leaveCheckout : undefined}
            />
          ) : (
            <StorefrontHeader
              brand={v.shellText?.brand}
              brandAssets={brandAssets}
              lang={v.lang}
              homeHref={v.href?.home}
              navigation={[
                {id: 'shop', href: v.href?.shop, label: v.shellText?.shop, current: v.nav?.shop},
                v.features?.weddings && {
                  id: 'weddings',
                  href: v.href?.weddings,
                  label: v.shellText?.weddings,
                  current: v.nav?.weddings
                },
                v.features?.journal && {
                  id: 'journal',
                  href: v.href?.journal,
                  label: v.shellText?.journal,
                  current: v.nav?.journal
                },
                v.live &&
                  v.href?.faq && {
                    id: 'faq',
                    href: v.href.faq,
                    label: v.shellText?.faq,
                    current: v.nav?.faq
                  },
                v.live &&
                  v.href?.contact && {
                    id: 'contact',
                    href: v.href.contact,
                    label: v.shellText?.contact,
                    current: v.nav?.contact
                  }
              ].filter(Boolean)}
              searchHref={v.href?.search}
              searchLabel={v.shellText?.search}
              accountHref={v.href?.account}
              accountLabel={v.shellText?.account}
              bagHref={v.href?.bag}
              bagLabel={bag.bagLabel}
              bagCount={bag.bagCount}
              language={
                v.hasLang
                  ? {
                      value: v.lang,
                      options: v.langOpts,
                      label: v.shellText?.langL,
                      alternative: v.otherLang
                    }
                  : undefined
              }
              onLanguageChange={v.setLang}
              onPickAlternativeLanguage={v.otherLang?.pick}
              menuLabel={v.shellText?.menu}
              onOpenMenu={() => setMenuOpen(true)}
            />
          )
        }
        menu={
          !enclosed && (
            <StorefrontMenu
              open={menuOpen}
              onClose={() => setMenuOpen(false)}
              title={v.shellText?.brand}
              closeLabel={v.shellText?.closeMenu}
              navigationLabel={v.shellText?.mainNav}
              navigation={asList(v.menuItems)}
              language={
                v.hasLang
                  ? {value: v.lang, options: v.langOpts, label: v.shellText?.langL}
                  : undefined
              }
              onLanguageChange={v.setLang}
              whatsappHref={v.waHref}
              whatsappLabel={v.shellText?.waLong}
            />
          )
        }
        notices={<OfflineNotice />}
        content={content}
        footer={
          enclosed ? (
            <StorefrontCheckoutFooter
              links={[
                ...asList(v.policyLinks),
                {href: v.href?.contact, label: v.shellText?.contact}
              ]}
              seals={asList(v.footer?.seals)}
              consentSettingsLabel={v.live ? undefined : v.shellText?.consent?.settings}
              onOpenConsent={v.live ? undefined : consent.open}
            />
          ) : (
            <StorefrontFooter
              homeHref={v.href?.home}
              brand={v.shellText?.brand}
              brandAssets={brandAssets}
              lang={v.lang}
              tagline={v.footer?.tagline}
              socialLabel={v.shellText?.footer?.social}
              socialLinks={asList(v.footer?.social)}
              visitLabel={v.shellText?.visit}
              address={v.footer?.address}
              findUs={v.footer?.findUs}
              directionsLinks={v.footer?.directions}
              directionsLabel={v.shellText?.footer?.directions}
              hours={v.shellText?.hours}
              phoneHref={v.phoneHref}
              phoneLabel={v.phoneLabel}
              secondaryPhone={v.footer?.secondaryPhone}
              emailHref={v.footer?.emailHref}
              email={v.footer?.email}
              seals={asList(v.footer?.seals)}
              copyright={v.footer?.copyright}
              credit={v.footer?.credit}
              groups={[
                {id: 'shop', title: v.shellText?.footer?.shop, links: asList(v.footer?.shop)},
                !v.live && {
                  id: 'studio',
                  title: v.shellText?.footer?.studio,
                  links: asList(v.footer?.studio)
                },
                !v.live && {
                  id: 'help',
                  title: v.shellText?.help,
                  links: [
                    {href: v.href?.faq, label: v.shellText?.faq, current: v.footer?.faqCurrent},
                    ...asList(v.policyLinks)
                  ]
                }
              ].filter(Boolean)}
              consentSettingsLabel={v.live ? undefined : v.shellText?.consent?.settings}
              onOpenConsent={v.live ? undefined : consent.open}
            />
          )
        }
        bottomBar={
          <StorefrontBottomBar
            consent={
              <StorefrontConsent
                shown={!v.live && consent.shown}
                title={v.shellText?.consent?.title}
                closeLabel={v.shellText?.consent?.close}
                onClose={consent.close}
                body={v.shellText?.consent?.body}
                policyHref={v.policyLink?.('privacy')?.href}
                policyLabel={v.shellText?.consent?.policy}
                onAccept={() => consent.choose('all')}
                acceptLabel={v.shellText?.consent?.accept}
                onEssential={() => consent.choose('essential')}
                essentialLabel={v.shellText?.consent?.essential}
              />
            }
            sticky={sticky}
            navigation={!enclosed && <BottomTabBar items={tabs} label={v.shellText?.mainNav} />}
          />
        }
      />
    </VendraProvider>
  );
}
