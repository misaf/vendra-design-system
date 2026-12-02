// The languages the components know, in one place: each one's BCP 47 tag (for Intl and React Aria),
// switch label, writing direction, digits (an Intl numbering system), calendar (an Intl calendar)
// and font family role. Pure data and helpers (it imports nothing); utils/locale.js has the hooks. Components and apps look these up instead of checking for 'en' or 'fa'.
// English and Persian are the defaults; a tenant offers more by passing its own table to
// VendraProvider's `locales`, e.g. {...LOCALES, ar: {code: 'ar', tag: 'ar-AE', label: 'ع', dir:
// 'rtl', digits: 'arab', calendar: 'gregory', font: 'arabic'}}, and adds that language's wording
// (VendraProvider's `messages`). English is the fallback for anything unknown.
export const LOCALES = {
  en: {
    code: 'en',
    tag: 'en-US',
    label: 'EN',
    switchName: 'EN, English',
    dir: 'ltr',
    digits: 'latn',
    calendar: 'gregory',
    font: 'latin'
  },
  fa: {
    code: 'fa',
    tag: 'fa-IR',
    label: 'فا',
    switchName: 'فا، فارسی',
    dir: 'rtl',
    digits: 'arabext',
    calendar: 'persian',
    font: 'persian'
  }
};

// Look up the full locale tag before its base language, then use the configured default.
export function localeConfig(locale, locales = LOCALES, defaultLocale = 'en') {
  const entries = Object.entries(locales);
  const lookup = code => entries.find(([key]) => key.toLowerCase() === code)?.[1];
  const tag = String(locale || '').toLowerCase();
  const fallback = defaultLocale.toLowerCase();
  return (
    lookup(tag) ||
    lookup(tag.split('-')[0]) ||
    lookup(fallback) ||
    lookup(fallback.split('-')[0]) ||
    entries[0]?.[1] ||
    LOCALES.en
  );
}

// A count's plural form in a language, by Intl.PluralRules: plural(2, {one: ' design', other: '
// designs'}, 'en') → ' designs'. A form the language uses but `forms` leaves out falls back to
// `other`.
export function plural(count, forms, locale = 'en', locales = LOCALES) {
  const rule = new Intl.PluralRules(localeConfig(locale, locales).tag).select(Number(count));
  return rule in forms ? forms[rule] : forms.other;
}
