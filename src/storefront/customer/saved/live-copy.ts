import {vfLocalize} from '../../store/store-config.js';
import type {StorefrontLocaleSettings} from '../../store/locale-settings.js';

const copy = {
  en: {
    title: 'Saved',
    loading: 'Loading saved products…',
    guest: 'Sign in to see your saved products.',
    signIn: 'Sign in',
    loadFailed: 'We couldn’t load your saved products.',
    writeFailed: 'We couldn’t update your saved products.',
    retry: 'Try again',
    unavailable: 'Product unavailable'
  },
  fa: {
    title: 'ذخیره‌ها',
    loading: 'در حال بارگیری محصولات ذخیره‌شده…',
    guest: 'برای دیدن محصولات ذخیره‌شده وارد شوید.',
    signIn: 'ورود',
    loadFailed: 'بارگیری محصولات ذخیره‌شده ممکن نبود.',
    writeFailed: 'به‌روزرسانی محصولات ذخیره‌شده ممکن نبود.',
    retry: 'تلاش دوباره',
    unavailable: 'محصول در دسترس نیست'
  },
  ar: {
    title: 'المحفوظات',
    loading: 'جارٍ تحميل المنتجات المحفوظة…',
    guest: 'سجّل الدخول للاطلاع على منتجاتك المحفوظة.',
    signIn: 'تسجيل الدخول',
    loadFailed: 'تعذّر تحميل منتجاتك المحفوظة.',
    writeFailed: 'تعذّر تحديث منتجاتك المحفوظة.',
    retry: 'حاول مرة أخرى',
    unavailable: 'المنتج غير متاح'
  }
};

export function liveWishlistCopy(lang: string, settings: StorefrontLocaleSettings) {
  return vfLocalize(copy, lang, settings);
}
