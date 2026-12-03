import {vfCopyLanguage} from '../../store/store-config.js';
// Bilingual notfound copy. Edit here, then run npm run build.
// Formatting helpers keep delivery fees and tenant-specific store details current.
/** @param {{lang: string, localeSettings?: import('../../store/locale-settings.js').StorefrontLocaleSettings}} S */
export function vfCopy(S) {
  return {
    en: {
      code: '404',
      hA: 'This page has',
      hB: 'wilted.',
      hP: 'The link may be old, or the bouquet is no longer in season. Everything else is still fresh.',
      home: 'Back home',
      popA: 'Fresh',
      popB: 'this week.'
    },
    fa: {
      code: '۴۰۴',
      hA: 'این صفحه',
      hB: 'پژمرده شده.',
      hP: 'شاید پیوند قدیمی است یا این دسته‌گل دیگر در فصل نیست. بقیه همه تازه‌اند.',
      home: 'صفحه اصلی',
      popA: 'تازه‌های',
      popB: 'این هفته.'
    }
  }[vfCopyLanguage(S.lang, S.localeSettings)];
}
