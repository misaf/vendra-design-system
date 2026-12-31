// Shared shell navigation: menus, tabs, store links and announcements.
import {profileName} from '../store/profile-presentation.ts';
import {vfFindProduct, vfProductId} from '../catalog/catalog.js';
import {VF_FREE_DELIVERY_THRESHOLD} from '../pricing/order-totals.js';
import {VF_ZONES} from '../delivery/delivery-zones.js';
import {vfDeliveryCutoff} from '../delivery/delivery-copy.js';
import {vfDeliveryDays} from '../delivery/delivery-schedule.js';
import {vfMoney} from '../pricing/formatting.js';
import {VF_POLICIES} from '../content/policy-documents.js';
import {VF_ROUTES, VF_ROUTE_EXTRA, vfPageRoute, vfRoutePath, vfRouteUrl} from './routing.js';
import {VF_STORE, vfLanguage, vfLocale} from '../store/store-config.js';
import {vfShellCopy} from './shell.js';
import {vfDayMonth, vfDayName} from '../delivery/time.js';
import {navigationDestinations, localizedNavigationText} from './navigation-settings.ts';
import {legacyShellConfiguration} from './legacy-shell-configuration.js';
import {VF_NAV} from '../../platform/browser/page-focus.js';
import {vfNow} from '../../platform/browser/environment.js';

// When an order placed now arrives in the first zone: today until its cut-off, otherwise the next
// open day ('' when none is open). sameDay says whether it is today.
export function vfNextDelivery(lang, settings) {
  const fa = lang === 'fa';
  const T = vfShellCopy(lang, settings);
  const zone = VF_ZONES[0];
  const next = vfDeliveryDays(zone.id).find(
    day => !day.soldOut && !day.pastCutoff && !day.noOpenSlots
  );
  if (!next) return {text: '', sameDay: false};
  if (next.offset === 0)
    return {text: T.sameDay.replace('{time}', vfDeliveryCutoff(zone, fa)), sameDay: true};
  return {
    text: T.nextDay
      .replace('{day}', vfDayName(next, lang))
      .replace('{date}', vfDayMonth(next.date, lang)),
    sameDay: false
  };
}
// The store's announcement in this language (its shorter phone version with `phone`, when it has one),
// or '' when the store has no message. {delivery} becomes when an order placed now arrives;
// {freeDelivery} becomes the free-delivery threshold.
function vfAnnouncementText(announcement, lang, money, phone = false, settings = undefined) {
  if (!announcement) return '';
  const text =
    (phone && localizedNavigationText(announcement.mobile, lang, settings.defaultLanguage)) ||
    localizedNavigationText(announcement.text, lang, settings.defaultLanguage) ||
    '';
  if (!announcement.deliveryTokens) return text;
  if (!text) return '';
  return text
    .replace('{delivery}', vfNextDelivery(lang, settings).text)
    .replace('{freeDelivery}', money(VF_FREE_DELIVERY_THRESHOLD))
    .trim();
}
export function vfBagBadge(count, copy, format) {
  const bagCount = count ? format(count) : undefined;
  return {
    bagCount,
    bagLabel: !count
      ? copy.bag
      : count === 1
        ? copy.bagOne
        : copy.bagMany.replace('{count}', String(bagCount))
  };
}
// Assemble the shell's routes, links, and navigation controls for this page.
export function vfShellNavigation(props, page) {
  const settings = props.localeSettings || VF_STORE;
  const tenant = props.tenant || VF_STORE.tenant;
  const shell = props.shell || legacyShellConfiguration(props, settings, tenant);
  const L = vfLanguage(props.lang, settings);
  const fa = L.split('-')[0] === 'fa';
  const locale = vfLocale(L, settings);
  const moneyLang = locale.code.split('-')[0];
  const m = value => vfMoney(value, moneyLang, locale);
  const {features, catalog} = shell;
  const offered = route => shell.enabledRoutes.includes(route);
  const details = shell.contact[L] || shell.contact[settings.defaultLanguage];
  const whatsapp = details?.whatsapp || '';
  const instagram = details?.instagram;
  const phone = details?.phone;
  const T = {...vfShellCopy(L, settings)};
  T.brand = profileName(shell.profile, L, settings);
  T.hours = details?.hours || '';
  T.address = details?.address || '';
  const tab =
    page === 'home'
      ? 'home'
      : ['bag', 'checkout'].includes(page)
        ? 'bag'
        : ['shop', 'product', 'saved', 'search'].includes(page)
          ? 'shop'
          : '';
  /** @type {Record<string, string>} */
  const href = {};
  VF_ROUTES.forEach(r => {
    if (!offered(r)) return;
    href[r] = vfRoutePath({
      lang: L,
      view: r,
      ...(catalog.examples && VF_ROUTE_EXTRA[r]),
      live: catalog.extendedSegments
    });
  });
  const isCurrent = {
    home: page === 'home',
    shop: ['shop', 'product'].includes(page),
    weddings: page === 'weddings',
    journal: ['journal', 'post'].includes(page),
    saved: page === 'saved',
    contact: page === 'contact',
    account: ['account', 'signin'].includes(page),
    track: page === 'track',
    faq: page === 'faq'
  };
  const navigationLinks = items =>
    navigationDestinations(items)
      .filter(item => offered(item.route))
      .map(({route, label}) => ({
        id: route,
        label: localizedNavigationText(label, L, settings.defaultLanguage) || T[route],
        current: isCurrent[route],
        href: href[route]
      }));
  const menuItems = navigationLinks(shell.navigation.menu);
  const policyLink = doc => ({
    href: vfRouteUrl({lang: L, view: 'policy', id: doc})
  });
  const policyDoc = page === 'policy' ? (props.doc ?? vfPageRoute(props).id ?? VF_POLICIES[0]) : '';
  // The click-through site switches in place; a standalone page opens itself in the site in that language.
  const setLang =
    props.setLang ||
    (lang => {
      location.href = vfRouteUrl({
        ...(catalog.examples && VF_ROUTE_EXTRA[page]),
        ...vfPageRoute(props),
        view: page,
        lang
      });
    });
  const langOpts = settings.languages.map(id => ({id, label: vfLocale(id, settings).label}));
  const alternative = langOpts.find(option => option.id !== L);
  const shopLink = cat => ({
    href: vfRouteUrl({lang: L, view: 'shop', cat, live: catalog.extendedSegments})
  });
  // Footer link columns, social links, contact lines and the bottom line.
  const F = T.footer;
  // Keep the copyright year identical during server rendering and browser hydration.
  const year = new Intl.DateTimeFormat(locale.tag, {
    timeZone: 'UTC',
    year: 'numeric',
    calendar: locale.calendar,
    numberingSystem: locale.digits
  }).format(vfNow());
  const footerLink = (r, label) => ({
    label,
    href: href[r],
    current: isCurrent[r] ? 'page' : undefined
  });
  const footer = {
    address: details?.address || '',
    findUs: details?.findUs || '',
    tagline: details?.tagline || '',
    secondaryPhone: details?.secondaryPhone,
    faqCurrent: isCurrent.faq ? 'page' : undefined,
    shop: [
      ...(offered('shop') ? [{...shopLink(catalog.allCategory), label: F.allFlowers}] : []),
      ...(offered('shop') && shell.categories.kind === 'ready' ? shell.categories.value : [])
        .slice(0, 4)
        .flatMap(category => {
          const slug = localizedNavigationText(category.slug, L, settings.defaultLanguage);
          const label = localizedNavigationText(category.name, L, settings.defaultLanguage);
          return slug && label ? [{...shopLink(slug), label}] : [];
        })
    ],
    studio: navigationLinks(shell.navigation.studio).map(item => footerLink(item.id, item.label)),
    social: [
      ...(instagram
        ? [
            {
              icon: 'instagram',
              label: F.instagram + ' ' + instagram.label,
              href: instagram.url,
              target: '_blank'
            }
          ]
        : []),
      ...(whatsapp
        ? [{icon: 'message-circle', label: T.wa, href: whatsapp, target: '_blank'}]
        : []),
      ...(details?.telegram
        ? [{icon: 'send', label: 'Telegram', href: details.telegram, target: '_blank'}]
        : []),
      ...(phone ? [{icon: 'phone', label: F.call + ' ' + phone.label, href: phone.href}] : [])
    ],
    directions: details?.directions || [],
    email: details?.email || '',
    emailHref: '',
    seals: shell.seals.kind === 'ready' ? shell.seals.value : [],
    copyright: T.brand ? '© ' + year + ' ' + T.brand + '. ' + F.rights : '',
    credit: shell.credit ? {before: F.credit, name: shell.credit.name, url: shell.credit.url} : null
  };
  footer.emailHref = footer.email ? 'mailto:' + footer.email : '';
  const count = props.bagCount ?? (props.store ? 0 : shell.fixtureBagCount || 0);
  const numbers =
    locale.digits !== 'latn'
      ? new Intl.NumberFormat(locale.tag, {numberingSystem: locale.digits, useGrouping: false})
      : null;
  // Keep the text intact around each digit, including phone prefixes and card suffix zeros.
  const n = numbers
    ? value => String(value).replace(/[0-9]/g, digit => numbers.format(Number(digit)))
    : value => String(value);
  const bag = vfBagBadge(count, T, numbers?.format ?? (value => value));
  const policyLinks = shell.policyDocuments.map(doc => ({
    ...policyLink(doc),
    label: T.policies[doc],
    current: /** @type {'page' | undefined} */ (doc === policyDoc ? 'page' : undefined)
  }));
  const groups = {
    shop: {id: 'shop', title: F.shop, links: footer.shop},
    studio: {id: 'studio', title: F.studio, links: footer.studio},
    help: {
      id: 'help',
      title: T.help,
      links: [...(href.faq ? [footerLink('faq', T.faq)] : []), ...policyLinks]
    }
  };
  const footerGroups = [...new Set(shell.navigation.footerOrder)]
    .filter(id => Object.hasOwn(groups, id))
    .map(id => groups[id])
    .filter(group => group.links.length || (group.id === 'help' && shell.consent));
  return {
    href,
    policyLink,
    policyLinks,
    footerGroups,
    productLink: (id, context = {}) => ({
      href: vfRouteUrl({
        lang: L,
        view: 'product',
        live: catalog.extendedSegments,
        id: catalog.examples ? vfProductId(id) || id : id,
        cat: catalog.examples ? vfFindProduct(id)?.cat : undefined,
        date: vfPageRoute(props).date,
        ...context
      })
    }),
    occasionLink: occasion => ({
      href: vfRouteUrl({lang: L, view: 'shop', cat: 'all', occasion})
    }),
    shopLink,
    lang: L,
    localeSettings: settings,
    fa,
    dir: locale.dir,
    tenant,
    brandAssets: shell.brandAssets,
    nav: {
      shop: isCurrent.shop,
      weddings: isCurrent.weddings,
      journal: isCurrent.journal,
      faq: isCurrent.faq,
      contact: isCurrent.contact
    },
    ...bag,
    skipGo: e => {
      e.preventDefault();
      VF_NAV.focusHeading();
    },
    standalone: !props.store,
    // Both versions render; CSS shows the phone one below 768px.
    live: props.live,
    announcement: vfAnnouncementText(shell.announcement, L, m, false, settings),
    announcementPhone: vfAnnouncementText(shell.announcement, L, m, true, settings),
    announcementKey:
      shell.announcement?.text.en || shell.announcement?.text[settings.defaultLanguage],
    consentEnabled: shell.consent,
    privacyHref: shell.policyDocuments.includes('privacy') ? policyLink('privacy').href : undefined,
    headerItems: navigationLinks(shell.navigation.header),
    // While same-day delivery is open, a delivery announcement links to the same-day designs.
    announcementLink:
      shell.announcement?.deliveryTokens &&
      localizedNavigationText(shell.announcement.text, L, settings.defaultLanguage)?.includes(
        '{delivery}'
      ) &&
      vfNextDelivery(L, settings).sameDay
        ? {
            label: T.shopSameDay,
            href: vfRouteUrl({view: 'shop', lang: L, cat: 'all', filters: ['same']})
          }
        : null,
    footer,
    menuItems,
    features,
    hasLang: langOpts.length > 1,
    setLang,
    // The mobile header has room for one shortcut. The menu shows the full list.
    otherLang: alternative && {
      label: alternative.label,
      name: vfLocale(alternative.id, settings).switchName ?? alternative.label,
      lang: alternative.id,
      pick: () => setLang(alternative.id)
    },
    langOpts,
    waHref: whatsapp || '',
    checkoutHelp: whatsapp
      ? {href: whatsapp, label: T.wa, target: '_blank'}
      : href.contact
        ? {href: href.contact, label: T.help}
        : undefined,
    // A WhatsApp chat with the message already written; pages use it to quote product codes.
    waWith: text => (whatsapp ? whatsapp + '?text=' + encodeURIComponent(text) : ''),
    phoneHref: phone?.href || '',
    phoneLabel: phone?.label || '',
    instagram,
    tabs: [
      {
        id: 'home',
        icon: 'house',
        label: T.home,
        href: href.home,
        current: tab === 'home'
      },
      {
        id: 'shop',
        icon: 'layout-grid',
        label: T.shop,
        href: href.shop,
        current: tab === 'shop'
      },
      ...(whatsapp
        ? [
            {
              id: 'wa',
              icon: 'message-circle',
              label: T.wa,
              href: whatsapp,
              target: '_blank'
            }
          ]
        : []),
      ...(href.bag
        ? [
            {
              id: 'bag',
              icon: 'shopping-bag',
              label: T.bag,
              href: href.bag,
              count: bag.bagCount,
              current: tab === 'bag'
            }
          ]
        : [])
    ],
    n,
    m,
    shellText: T,
    t: T
  };
}
