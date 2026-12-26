import {vfLocalize} from '../../store/store-config.js';
import type {StorefrontLocaleSettings} from '../../store/locale-settings.js';

const copy = {
  en: {
    unavailable: 'Unavailable to order',
    signIn: 'Sign in to order',
    viewBag: 'View bag',
    existing: 'Already in your bag',
    estimated: 'Estimated total',
    estimatedHint: 'The current price and stock will be checked when you add this product.',
    invalid: 'The price or available quantity has changed. Check the product and try again.',
    failed: 'The request could not be confirmed. Try again to check your bag.',
    pending: 'Adding to bag…',
    question: 'Hello, I have a question about product {code}.'
  },
  fa: {
    unavailable: 'برای سفارش در دسترس نیست',
    signIn: 'برای سفارش وارد شوید',
    viewBag: 'مشاهدهٔ سبد',
    existing: 'از قبل در سبد خرید شماست',
    estimated: 'مبلغ تخمینی',
    estimatedHint: 'قیمت و موجودی هنگام افزودن محصول بررسی می‌شود.',
    invalid: 'قیمت یا تعداد موجود تغییر کرده است. محصول را بررسی کنید و دوباره تلاش کنید.',
    failed: 'نتیجهٔ درخواست تأیید نشد. برای بررسی سبد دوباره تلاش کنید.',
    pending: 'در حال افزودن به سبد…',
    question: 'سلام، دربارهٔ محصول با کد {code} پرسشی دارم.'
  },
  ar: {
    unavailable: 'غير متاح للطلب',
    signIn: 'سجل الدخول للطلب',
    viewBag: 'عرض السلة',
    existing: 'موجود بالفعل في سلتك',
    estimated: 'المجموع التقديري',
    estimatedHint: 'يتم التحقق من السعر والمخزون عند إضافة المنتج.',
    invalid: 'تغير السعر أو الكمية المتاحة. تحقق من المنتج وحاول مرة أخرى.',
    failed: 'تعذر تأكيد الطلب. حاول مرة أخرى للتحقق من سلتك.',
    pending: 'جارٍ الإضافة إلى السلة…',
    question: 'مرحبًا، لدي سؤال عن المنتج {code}.'
  }
};
export const publicProductCopy = (lang: string, settings: StorefrontLocaleSettings) =>
  vfLocalize(copy, lang, settings);
