// Shared shell navigation: menus, tabs, store links and announcements.
import {profileDetails, profileName} from '../store/profile-presentation.ts';
import {vfBrand} from '../store/brand.js';
import {vfFindProduct, vfProductId} from '../catalog/catalog.js';
import {VF_FREE_DELIVERY_THRESHOLD} from '../pricing/order-totals.js';
import {VF_ZONES} from '../delivery/delivery-zones.js';
import {vfDeliveryCutoff} from '../delivery/delivery-copy.js';
import {vfDeliveryDays} from '../delivery/delivery-schedule.js';
import {vfMoney} from '../pricing/formatting.js';
import {vfDirections} from '../delivery/location.js';
import {vfTenant} from '../../platform/tenant/tenant.js';
import {VF_POLICIES} from '../content/policy-documents.js';
import {VF_ROUTES, VF_ROUTE_EXTRA, vfPageRoute, vfRoutePath, vfRouteUrl} from './routing.js';
import {VF_STORE, vfFeatures, vfLanguage, vfLocale, vfLocalize} from '../store/store-config.js';
import {VF_CATEGORY_COPY} from '../catalog/categories.js';
import {vfShellCopy} from './shell.js';
import {vfDayMonth, vfDayName} from '../delivery/time.js';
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
export function vfAnnouncementSource(lang, phone, settings) {
  const announcement = VF_STORE.announcement;
  if (!announcement) return '';
  const {mobile, ...text} = announcement;
  return (phone && vfLocalize(mobile, lang, settings)) || vfLocalize(text, lang, settings) || '';
}
function vfAnnouncementText(lang, money, phone = false, settings = undefined) {
  const text = vfAnnouncementSource(lang, phone, settings);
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
  const tenant = props.live ? props.tenant : vfTenant(props.tenant);
  const L = vfLanguage(props.lang, settings);
  const fa = L.split('-')[0] === 'fa';
  const locale = vfLocale(L, settings);
  const moneyLang = locale.code.split('-')[0];
  const m = value => vfMoney(value, moneyLang, locale);
  const features = props.live
    ? {
        ...vfFeatures(),
        weddings: false,
        journal: !!props.liveJournal,
        newsletter: !!props.liveNewsletter
      }
    : vfFeatures();
  // Pages a store can turn off, and their links with them.
  const offered = route =>
    props.live
      ? ['home', 'shop', 'search', 'product', 'faq', 'contact'].includes(route) ||
        (['bag', 'checkout'].includes(route) && props.liveOrdering) ||
        (route === 'saved' && props.liveWishlist) ||
        (route === 'journal' && features.journal) ||
        (props.liveCustomerAccount && ['account', 'signin'].includes(route))
      : features[route] !== false;
  const profile = props.live ? props.profile : undefined;
  const details = profile ? profileDetails(profile, L, locale.tag) : null;
  const whatsapp = details ? details.whatsapp : VF_STORE.whatsapp;
  const instagram = details ? details.instagram : VF_STORE.instagram;
  const phone = details
    ? details.phone
    : {label: VF_STORE.phoneLabel, href: 'tel:' + VF_STORE.phone};
  const T = {...vfShellCopy(L, settings)};
  if (props.profile) T.brand = profileName(props.profile, L, settings);
  if (profile) {
    T.hours = details.hours;
    T.address = details.address;
  }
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
    href[r] = vfRoutePath({lang: L, view: r, ...(!props.live && VF_ROUTE_EXTRA[r])});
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
  const menuItems = [
    'home',
    'shop',
    'weddings',
    'journal',
    'saved',
    'contact',
    'account',
    'track',
    'faq'
  ]
    .filter(offered)
    .map(r => ({
      label: T[r],
      current: isCurrent[r],
      href: href[r]
    }));
  const policyLink = doc => ({
    href: vfRouteUrl({lang: L, view: 'policy', id: doc})
  });
  const policyDoc = page === 'policy' ? (props.doc ?? vfPageRoute(props).id ?? VF_POLICIES[0]) : '';
  // The click-through site switches in place; a standalone page opens itself in the site in that language.
  const setLang =
    props.setLang ||
    (lang => {
      location.href = vfRouteUrl({
        ...VF_ROUTE_EXTRA[page],
        ...vfPageRoute(props),
        view: page,
        lang
      });
    });
  const langOpts = settings.languages.map(id => ({id, label: vfLocale(id, settings).label}));
  const alternative = langOpts.find(option => option.id !== L);
  const shopLink = cat => ({
    href: vfRouteUrl({lang: L, view: 'shop', cat, live: props.live})
  });
  // Footer link columns, social links, contact lines and the bottom line.
  const F = T.footer;
  const year = new Intl.DateTimeFormat(locale.tag, {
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
    address: details ? details.address : vfLocalize(VF_STORE.address, L, settings),
    findUs: !details && VF_STORE.findUs ? vfLocalize(VF_STORE.findUs, L, settings) : '',
    tagline: !details && VF_STORE.tagline ? vfLocalize(VF_STORE.tagline, L, settings) : '',
    secondaryPhone: details?.secondaryPhone,
    faqCurrent: isCurrent.faq ? 'page' : undefined,
    shop: [
      {...shopLink(props.live ? undefined : 'all'), label: F.allFlowers},
      ...(props.live ? [] : ['bouquets', 'boxes', 'orchids', 'bridal']).map(cat => ({
        ...shopLink(cat),
        label: vfLocalize(VF_CATEGORY_COPY, L, settings)[cat]
      }))
    ],
    studio: ['weddings', 'journal', 'contact', 'track', 'account', 'saved']
      .filter(offered)
      .map(r => footerLink(r, T[r])),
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
    directions: details ? details.directions : vfDirections(VF_STORE.studio, L),
    email: details ? details.email : VF_STORE.email || '',
    emailHref: '',
    seals: details ? [] : VF_STORE.trustSeals || [],
    copyright: '© ' + year + ' ' + T.brand + '. ' + F.rights,
    credit:
      !details && VF_STORE.credit
        ? {before: F.credit, name: VF_STORE.credit.name, url: VF_STORE.credit.url}
        : null
  };
  footer.emailHref = footer.email ? 'mailto:' + footer.email : '';
  const count = props.bagCount ?? (props.live || props.store ? 0 : 2);
  const numbers =
    locale.digits !== 'latn'
      ? new Intl.NumberFormat(locale.tag, {numberingSystem: locale.digits, useGrouping: false})
      : null;
  // Keep the text intact around each digit, including phone prefixes and card suffix zeros.
  const n = numbers
    ? value => String(value).replace(/[0-9]/g, digit => numbers.format(Number(digit)))
    : value => String(value);
  const bag = vfBagBadge(count, T, numbers?.format ?? (value => value));
  return {
    href,
    policyLink,
    policyLinks: (props.live ? [] : VF_POLICIES).map(doc => ({
      ...policyLink(doc),
      label: T.policies[doc],
      current: /** @type {'page' | undefined} */ (doc === policyDoc ? 'page' : undefined)
    })),
    productLink: (id, context = {}) => ({
      href: vfRouteUrl({
        lang: L,
        view: 'product',
        live: props.live,
        id: props.live ? id : vfProductId(id) || id,
        cat: props.live ? undefined : vfFindProduct(id)?.cat,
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
    brandAssets: vfBrand(tenant),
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
    announcement: !props.live && vfAnnouncementText(L, m, false, settings),
    announcementPhone: !props.live && vfAnnouncementText(L, m, true, settings),
    announcementKey: VF_STORE.announcement?.en,
    // While same-day delivery is open, a delivery announcement links to the same-day designs.
    announcementLink:
      !props.live &&
      vfAnnouncementSource(L, false, settings).includes('{delivery}') &&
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
      : {href: href.contact, label: T.help},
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
