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
        noPublished: 'No stories have been published yet',
        unavailable: 'The journal is temporarily unavailable',
        articleUnavailable: 'This story is temporarily unavailable',
        all: 'All',
        clear: 'Clear search',
        loading: 'Loading stories',
        studio: 'Studio life'
      },
      fa: {
        search: 'جست‌وجوی مطالب',
        empty: 'مطلبی پیدا نشد',
        noPublished: 'هنوز مطلبی منتشر نشده است',
        unavailable: 'دفترچه موقتاً در دسترس نیست',
        articleUnavailable: 'این مطلب موقتاً در دسترس نیست',
        all: 'همه',
        clear: 'پاک کردن جست‌وجو',
        loading: 'در حال بارگذاری مطالب',
        studio: 'پشت صحنه'
      }
    }[vfCopyLanguage(S.lang, S.localeSettings)]
  };
}

/** Public journal chrome is generic and does not include the demo brand. */
export function publicJournalCopy(S) {
  const copy = vfCopy(S);
  return vfCopyLanguage(S.lang, S.localeSettings) === 'fa' ? {...copy, hB: 'فروشگاه.'} : copy;
}
