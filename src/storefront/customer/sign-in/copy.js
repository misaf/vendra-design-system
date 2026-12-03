// Bilingual signin copy. Edit here, then run npm run build.
// Formatting helpers keep delivery fees and tenant-specific store details current.
import {vfFeatures, vfCopyLanguage} from '../../store/store-config.js';
export function vfCopy(S) {
  return {
    en: {
      inA: 'Sign',
      inB: 'in.',
      inP: 'Enter your mobile number. We’ll text you a five-digit code — no password needed.',
      phone: 'Mobile number',
      phoneErr: 'Enter a valid mobile number.',
      send: 'Send code',
      terms: {
        before: 'By continuing you agree to our ',
        terms: 'terms of use',
        and: ' and ',
        privacy: 'privacy policy',
        after: '.'
      },
      codeA: 'Check your',
      codeB: 'messages.',
      code: 'Five-digit code',
      codeHint: 'We check it as soon as all five digits are in. Any five digits work in this demo.',
      codeErr: 'Enter all five digits.',
      verify: 'Sign in',
      change: 'Change number',
      resent: 'We sent a new code. It replaces the last one.',
      backToCheckout: 'Back to checkout',
      // Completion greeting: [title, accent], with or without the customer's first name.
      okBack: name => (name ? ['Welcome back,', name + '.'] : ['Welcome', 'back.']),
      okNew: name => (name ? ['Welcome,', name + '.'] : ['You’re', 'signed in.']),
      okNameHint: 'Add your name so we can greet you properly.',
      okNameLink: 'Add your name',
      okP: vfFeatures().reminders
        ? 'Your orders, addresses and reminders are waiting.'
        : 'Your orders and addresses are waiting.',
      toAccount: 'Go to my account',
      codeMessage: phone => 'We sent a code to \u2066' + phone + '\u2069.'
    },
    fa: {
      inA: 'ورود',
      inB: 'به حساب.',
      inP: 'شماره موبایل خود را وارد کنید. یک کد پنج‌رقمی برایتان پیامک می‌کنیم — رمز لازم نیست.',
      phone: 'شماره موبایل',
      phoneErr: 'شماره موبایل معتبر وارد کنید.',
      send: 'ارسال کد',
      terms: {
        before: 'با ادامه، ',
        terms: 'شرایط استفاده',
        and: ' و ',
        privacy: 'حریم خصوصی',
        after: ' را می‌پذیرید.'
      },
      codeA: 'پیامک‌ها را',
      codeB: 'ببینید.',
      code: 'کد پنج‌رقمی',
      codeHint:
        'به‌محض واردشدن هر پنج رقم، کد را بررسی می‌کنیم. در این نمونه هر پنج رقمی پذیرفته می‌شود.',
      codeErr: 'هر پنج رقم را وارد کنید.',
      verify: 'ورود',
      change: 'تغییر شماره',
      resent: 'کد تازه فرستادیم؛ کد قبلی دیگر کار نمی‌کند.',
      backToCheckout: 'بازگشت به ادامه خرید',
      okBack: name => (name ? ['خوش برگشتید،', name + '.'] : ['خوش', 'برگشتید.']),
      okNew: name => (name ? ['خوش آمدید،', name + '.'] : ['وارد', 'شدید.']),
      okNameHint: 'نام خود را اضافه کنید تا شما را به نام صدا کنیم.',
      okNameLink: 'افزودن نام',
      okP: vfFeatures().reminders
        ? 'سفارش‌ها، آدرس‌ها و یادآورهای شما آماده‌اند.'
        : 'سفارش‌ها و آدرس‌های شما آماده‌اند.',
      toAccount: 'رفتن به حساب',
      codeMessage: phone => 'کد را به \u2066' + phone + '\u2069 فرستادیم.'
    }
  }[vfCopyLanguage(S.lang, S.localeSettings)];
}
