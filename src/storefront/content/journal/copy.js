import {vfCopyLanguage} from '../../store/store-config.js';
// Bilingual journal copy. Edit here, then run npm run build.
// Formatting helpers keep delivery fees and tenant-specific store details current.
export function vfCopy(S) {
  const result = {
    en: {
      eb: 'Notes from the studio',
      hA: 'The',
      hB: 'journal.',
      read: 'Read the story',
      categories: 'Story categories'
    },
    fa: {
      eb: 'یادداشت‌های استودیو',
      hA: 'دفترچه',
      hB: 'وندرا.',
      read: 'خواندن مطلب',
      categories: 'دسته‌بندی مطالب'
    }
  }[vfCopyLanguage(S.lang, S.localeSettings)];
  return {
    ...result,
    migration: {
      en: {
        search: 'Search stories',
        empty: 'No stories match',
        clear: 'Clear search',
        loading: 'Loading stories',
        studio: 'Studio life'
      },
      fa: {
        search: 'جست‌وجوی مطالب',
        empty: 'مطلبی پیدا نشد',
        clear: 'پاک کردن جست‌وجو',
        loading: 'در حال بارگذاری مطالب',
        studio: 'پشت صحنه'
      }
    }[vfCopyLanguage(S.lang, S.localeSettings)]
  };
}
