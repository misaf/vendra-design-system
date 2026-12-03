// Bilingual shop copy. Edit here, then run npm run build.
// Formatting helpers keep delivery fees and tenant-specific store details current.
import {vfPlural, vfLocalize} from '../../store/store-config.js';
export function vfCopy(S) {
  const n = S.n;
  const copy = {
    en: {
      eyebrow: 'All flowers',
      titleA: 'The',
      titleB: 'shop.',
      cats: 'Categories',
      quickFilters: 'Quick filters',
      sort: 'Sort by',
      occasion: 'Occasion',
      emptyA: 'Nothing here',
      emptyB: '— for now.',
      emptyP: 'Try another category or clear the filters.',
      clear: 'Clear filters',
      deliverOn: 'Delivery day',
      dateHint:
        'Same-day designs can go today; the rest from tomorrow. Times follow Karaj delivery cut-offs.',
      anyDay: 'Any day',
      soldOut: 'sold out',
      closed: 'closed',
      deliversOn: 'Delivers {day}',
      showResults: 'Show {count}',
      sortOptions: [
        {
          value: 'featured',
          label: 'Featured'
        },
        {
          value: 'low',
          label: 'Price: low to high'
        },
        {
          value: 'high',
          label: 'Price: high to low'
        }
      ],
      // {price} is the quick filter's price limit, in the store's currency.
      chipLabels: {
        ready: 'Ready to send',
        under3: 'Under {price}',
        same: 'Same day',
        roses: 'Roses'
      },
      designCount: value => value + vfPlural(value, {one: ' design', other: ' designs'}),
      showMore: 'Show more',
      showing: (shown, total) =>
        shown < total
          ? 'Showing ' + shown + ' of ' + total + ' designs'
          : 'Showing all ' + total + ' designs'
    },
    fa: {
      eyebrow: 'همه گل‌ها',
      titleA: 'فروشگاه',
      titleB: 'وندرا.',
      cats: 'دسته‌بندی‌ها',
      quickFilters: 'فیلترهای سریع',
      sort: 'مرتب‌سازی',
      occasion: 'مناسبت',
      emptyA: 'چیزی پیدا نشد',
      emptyB: '— فعلاً.',
      emptyP: 'دسته‌بندی دیگری را امتحان کنید یا فیلترها را پاک کنید.',
      clear: 'پاک کردن فیلترها',
      deliverOn: 'روز ارسال',
      dateHint:
        'طرح‌های ارسال همان روز از امروز و بقیه از فردا ارسال می‌شوند. زمان‌ها بر اساس مهلت سفارش در کرج است.',
      anyDay: 'هر روز',
      soldOut: 'تکمیل',
      closed: 'بسته',
      deliversOn: 'ارسال {day}',
      showResults: 'نمایش {count}',
      sortOptions: [
        {
          value: 'featured',
          label: 'پیشنهادی'
        },
        {
          value: 'low',
          label: 'قیمت: کم به زیاد'
        },
        {
          value: 'high',
          label: 'قیمت: زیاد به کم'
        }
      ],
      chipLabels: {
        ready: 'آماده ارسال',
        under3: 'زیر {price}',
        same: 'ارسال همان روز',
        roses: 'رز'
      },
      designCount: value => n(value) + ' طرح',
      showMore: 'نمایش بیشتر',
      showing: (shown, total) =>
        shown < total
          ? 'نمایش ' + n(shown) + ' از ' + n(total) + ' طرح'
          : 'نمایش همه ' + n(total) + ' طرح'
    },
    ar: {
      eyebrow: 'كل الزهور',
      titleA: 'متجر',
      titleB: 'فندرا.',
      cats: 'الفئات',
      quickFilters: 'عوامل تصفية سريعة',
      sort: 'الترتيب حسب',
      occasion: 'المناسبة',
      emptyA: 'لا توجد نتائج',
      emptyB: 'حاليًا.',
      emptyP: 'جرّب فئة أخرى أو أزل عوامل التصفية.',
      clear: 'إزالة عوامل التصفية',
      deliverOn: 'يوم التوصيل',
      dateHint: 'اختر يوم التوصيل لمعرفة التنسيقات المتوفرة.',
      anyDay: 'أي يوم',
      soldOut: 'نفد المخزون',
      closed: 'مغلق',
      deliversOn: 'التوصيل {day}',
      showResults: 'عرض {count}',
      sortOptions: [
        {value: 'featured', label: 'مختارات'},
        {value: 'low', label: 'السعر من الأقل إلى الأعلى'},
        {value: 'high', label: 'السعر من الأعلى إلى الأقل'}
      ],
      chipLabels: {
        ready: 'جاهزة للتوصيل',
        under3: 'أقل من {price}',
        same: 'اليوم نفسه',
        roses: 'ورود'
      },
      designCount: value => n(value) + ' تنسيق',
      showMore: 'عرض المزيد',
      showing: (shown, total) => 'عرض ' + n(shown) + ' من ' + n(total) + ' تنسيق'
    }
  };
  return {
    ...vfLocalize(copy, S.lang, S.localeSettings),
    migration: vfLocalize(
      {
        en: {
          price: 'Price range',
          stock: 'In stock only',
          filters: 'Filters',
          loading: 'Loading products',
          failed: 'Products could not be loaded',
          retry: 'Try again'
        },
        fa: {
          price: 'بازه قیمت',
          stock: 'فقط موجود',
          filters: 'فیلترها',
          loading: 'در حال بارگذاری محصولات',
          failed: 'بارگذاری محصولات ناموفق بود',
          retry: 'تلاش دوباره'
        },
        ar: {
          price: 'نطاق السعر',
          stock: 'المتوفر فقط',
          filters: 'عوامل التصفية',
          loading: 'جارٍ تحميل المنتجات',
          failed: 'تعذّر تحميل المنتجات',
          retry: 'حاول مرة أخرى'
        }
      },
      S.lang,
      S.localeSettings
    )
  };
}
