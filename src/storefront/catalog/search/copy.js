// Bilingual search copy. Edit here, then run npm run build.
// Formatting helpers keep delivery fees and tenant-specific store details current.
import {vfPlural, vfLocalize} from '../../store/store-config.js';
export function vfCopy(S) {
  const n = S.n;
  return vfLocalize(
    {
      en: {
        label: 'Search the shop',
        ph: 'Roses, “birthday” or a product code…',
        close: 'Close search',
        popular: 'Popular',
        noneA: 'No flowers match',
        noneB: '— yet.',
        noneP: 'Try a flower, a colour, an occasion or a product code.',
        labels: {
          tryAnotherSearch: 'Try another search',
          browseTheShop: 'Browse the shop'
        },
        popularTerms: ['Roses', 'Orchid', 'Box', 'Bridal'],
        resultCount: value => value + vfPlural(value, {one: ' result', other: ' results'})
      },
      fa: {
        label: 'جستجو در فروشگاه',
        ph: 'رز، «تولد» یا کد محصول…',
        close: 'بستن جستجو',
        popular: 'جستجوهای پرطرفدار',
        noneA: 'گلی پیدا نشد',
        noneB: '— فعلاً.',
        noneP: 'نام گل، رنگ، مناسبت یا کد محصول را امتحان کنید.',
        labels: {
          tryAnotherSearch: 'جستجوی دوباره',
          browseTheShop: 'رفتن به فروشگاه'
        },
        popularTerms: ['رز', 'ارکیده', 'باکس', 'عروس'],
        resultCount: value => n(value) + ' نتیجه'
      },
      ar: {
        label: 'البحث في المتجر',
        ph: 'ورود، عيد ميلاد أو رمز منتج…',
        close: 'إغلاق البحث',
        popular: 'عمليات بحث شائعة',
        noneA: 'لم نجد زهورًا',
        noneB: 'تطابق بحثك.',
        noneP: 'جرّب اسم زهرة أو لونًا أو مناسبة أو رمز منتج.',
        labels: {tryAnotherSearch: 'جرّب بحثًا آخر', browseTheShop: 'تصفح المتجر'},
        popularTerms: ['ورود', 'أوركيد', 'صندوق زهور', 'باقة عروس'],
        resultCount: value => n(value) + ' نتيجة'
      }
    },
    S.lang,
    S.localeSettings
  );
}
