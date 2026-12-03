// Shared bilingual navigation labels. Store identity stays in store-config.js.
import {VF_STORE, vfLocalize} from '../store/store-config.js';
import {vfHoursText} from '../store/store-hours.js';
export const VF_SHELL = {
  en: {
    brand: VF_STORE.brand.en,
    home: 'Home',
    shop: 'Shop',
    weddings: 'Weddings',
    journal: 'Journal',
    search: 'Search',
    account: 'Account',
    bag: 'Bag',
    bagOne: 'Bag, 1 item',
    bagMany: 'Bag, {count} items',
    wa: 'WhatsApp',
    menu: 'Menu',
    mainNav: 'Main',
    visit: 'Visit',
    address: VF_STORE.address.en,
    hours: vfHoursText('en'),
    contact: 'Contact',
    photo: 'Bouquet photo',
    save: 'Save',
    saved: 'Saved',
    track: 'Track an order',
    closeMenu: 'Close menu',
    discount: 'Discount',
    news: 'Store news',
    dismissNews: 'Dismiss message',
    sameDay: 'Order by {time} for same-day delivery in Karaj.',
    nextDay: 'Next delivery in Karaj: {day}, {date}.',
    shopSameDay: 'Shop same-day',
    waLong: 'Order on WhatsApp',
    langL: 'Language',
    faq: 'FAQ',
    help: 'Help',
    backToBag: 'Back to bag',
    leaveCheckout: {
      title: 'Leave checkout?',
      body: 'You’ll return to the storefront home page.',
      stay: 'Stay in checkout',
      confirm: 'Go to home'
    },
    balanceDiscount: 'Balance discount · {percent}%',
    footer: {
      shop: 'Shop',
      allFlowers: 'All flowers',
      studio: 'The studio',
      social: 'Follow and message us',
      instagram: 'Instagram',
      call: 'Call',
      directions: 'Get directions',
      rights: 'All rights reserved.',
      credit: 'Designed and built by'
    },
    policies: {
      shipping: 'Shipping & delivery',
      returns: 'Returns & refunds',
      privacy: 'Privacy',
      terms: 'Terms of use',
      accessibility: 'Accessibility'
    },
    consent: {
      title: 'Your privacy',
      body: 'We keep your bag, saved designs and sign-in on this device so the shop works. With your OK, we also count visits (no names or numbers) to improve the site.',
      accept: 'Allow visit counts',
      essential: 'Essential only',
      policy: 'Privacy policy',
      settings: 'Cookie settings',
      close: 'Close without choosing'
    },
    skip: 'Skip to main content'
  },
  fa: {
    brand: VF_STORE.brand.fa,
    home: 'خانه',
    shop: 'فروشگاه',
    weddings: 'عروسی',
    journal: 'دفترچه',
    search: 'جستجو',
    account: 'حساب',
    bag: 'سبد',
    bagOne: 'سبد، ۱ کالا',
    bagMany: 'سبد، {count} کالا',
    wa: 'واتساپ',
    menu: 'منو',
    mainNav: 'منوی اصلی',
    visit: 'آدرس',
    address: VF_STORE.address.fa,
    hours: vfHoursText('fa'),
    contact: 'تماس',
    photo: 'عکس دسته‌گل',
    save: 'ذخیره',
    saved: 'ذخیره‌ها',
    track: 'پیگیری سفارش',
    closeMenu: 'بستن منو',
    discount: 'تخفیف',
    news: 'خبر فروشگاه',
    dismissNews: 'بستن پیام',
    sameDay: 'سفارش تا ساعت {time}، تحویل همان روز در کرج.',
    nextDay: 'نزدیک‌ترین تحویل در کرج: {day}، {date}.',
    shopSameDay: 'خرید برای امروز',
    waLong: 'سفارش در واتساپ',
    langL: 'زبان',
    faq: 'پرسش‌های متداول',
    help: 'راهنما',
    backToBag: 'بازگشت به سبد',
    leaveCheckout: {
      title: 'از فرایند خرید خارج می‌شوید؟',
      body: 'به صفحهٔ اصلی فروشگاه برمی‌گردید.',
      stay: 'ادامهٔ خرید',
      confirm: 'رفتن به صفحهٔ اصلی'
    },
    balanceDiscount: 'تخفیف کیف پول، ٪{percent}',
    footer: {
      shop: 'فروشگاه',
      allFlowers: 'همه گل‌ها',
      studio: 'استودیو',
      social: 'دنبال کنید و پیام دهید',
      instagram: 'اینستاگرام',
      call: 'تماس تلفنی',
      directions: 'مسیریابی',
      rights: 'همه حقوق محفوظ است.',
      credit: 'طراحی و ساخت:'
    },
    policies: {
      shipping: 'ارسال و تحویل',
      returns: 'بازگشت و بازپرداخت',
      privacy: 'حریم خصوصی',
      terms: 'شرایط استفاده',
      accessibility: 'دسترس‌پذیری'
    },
    consent: {
      title: 'حریم خصوصی شما',
      body: 'سبد خرید، طرح‌های ذخیره‌شده و ورود شما را روی همین دستگاه نگه می‌داریم تا فروشگاه کار کند. اگر اجازه دهید، تعداد بازدیدها را هم (بدون نام یا شماره) می‌شماریم تا سایت را بهتر کنیم.',
      accept: 'اجازه شمارش بازدید',
      essential: 'فقط ضروری',
      policy: 'حریم خصوصی',
      settings: 'تنظیمات کوکی',
      close: 'بستن بدون انتخاب'
    },
    skip: 'رفتن به محتوای اصلی'
  }
};

const arabic = {
  brand: 'زهور فندرا',
  home: 'الرئيسية',
  shop: 'المتجر',
  weddings: 'حفلات الزفاف',
  journal: 'المجلة',
  search: 'البحث',
  account: 'الحساب',
  bag: 'السلة',
  bagOne: 'السلة، منتج واحد',
  bagMany: 'السلة، {count} من المنتجات',
  menu: 'القائمة',
  mainNav: 'التنقل الرئيسي',
  visit: 'زيارة المتجر',
  contact: 'اتصل بنا',
  photo: 'صورة الباقة',
  save: 'حفظ',
  saved: 'المحفوظات',
  track: 'تتبع الطلب',
  closeMenu: 'إغلاق القائمة',
  discount: 'الخصم',
  news: 'أخبار المتجر',
  dismissNews: 'إغلاق الرسالة',
  sameDay: 'اطلب قبل الساعة {time} للتوصيل في اليوم نفسه في كرج.',
  nextDay: 'موعد التوصيل التالي في كرج: {day}، {date}.',
  shopSameDay: 'تسوق للتوصيل اليوم',
  langL: 'اللغة',
  faq: 'الأسئلة الشائعة',
  help: 'المساعدة',
  backToBag: 'العودة إلى السلة',
  footer: {
    allFlowers: 'كل الزهور',
    call: 'اتصل بـ',
    rights: 'جميع الحقوق محفوظة.',
    credit: 'تصميم'
  }
};

export function vfShellCopy(lang, settings) {
  const fallback = vfLocalize(VF_SHELL, lang, settings);
  const ar = {...fallback, ...arabic, footer: {...fallback.footer, ...arabic.footer}};
  return vfLocalize({...VF_SHELL, ar}, lang, settings);
}
