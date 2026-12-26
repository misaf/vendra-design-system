import {vfLocalize} from '../store/store-config.js';

const copy = {
  en: {
    newest: 'Newest',
    position: 'Store order',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    pages: 'Catalog pages',
    catalog: 'Flower catalog',
    empty: 'No products are available in this selection.',
    priceUnavailable: 'Price unavailable',
    stockUnavailable: 'Availability unknown',
    restricted: 'Online ordering is unavailable.',
    featureUnavailable: 'This feature is currently unavailable.',
    error: 'The catalog is temporarily unavailable.',
    retry: 'Try again',
    all: 'All flowers',
    photoUnavailable: 'No product photo available'
  },
  fa: {
    newest: 'جدیدترین',
    position: 'ترتیب فروشگاه',
    previousPage: 'صفحهٔ قبل',
    nextPage: 'صفحهٔ بعد',
    pages: 'صفحه‌های فهرست',
    catalog: 'فهرست گل‌ها',
    empty: 'در این بخش محصولی موجود نیست.',
    priceUnavailable: 'قیمت در دسترس نیست',
    stockUnavailable: 'موجودی مشخص نیست',
    restricted: 'ثبت سفارش آنلاین در دسترس نیست.',
    featureUnavailable: 'این قابلیت در حال حاضر در دسترس نیست.',
    error: 'فهرست محصولات موقتاً در دسترس نیست.',
    retry: 'تلاش دوباره',
    all: 'همهٔ گل‌ها',
    photoUnavailable: 'عکس محصول در دسترس نیست'
  },
  ar: {
    newest: 'الأحدث',
    position: 'ترتيب المتجر',
    previousPage: 'الصفحة السابقة',
    nextPage: 'الصفحة التالية',
    pages: 'صفحات الكتالوج',
    catalog: 'كتالوج الزهور',
    empty: 'لا توجد منتجات في هذه المجموعة.',
    priceUnavailable: 'السعر غير متاح',
    stockUnavailable: 'التوفر غير معروف',
    restricted: 'الطلب عبر الإنترنت غير متاح.',
    featureUnavailable: 'هذه الميزة غير متاحة حاليًا.',
    error: 'الكتالوج غير متاح مؤقتًا.',
    retry: 'حاول مرة أخرى',
    all: 'كل الزهور',
    photoUnavailable: 'لا توجد صورة للمنتج'
  }
};

export function liveCatalogCopy(lang, settings) {
  return vfLocalize(copy, lang, settings);
}
