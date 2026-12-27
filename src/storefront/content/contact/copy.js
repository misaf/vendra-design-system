import {vfCopyLanguage} from '../../store/store-config.js';
// Bilingual contact copy. Edit here, then run npm run build.
export function vfCopy(S) {
  return {
    en: {
      demoTitle: 'Demo preview complete',
      demoBody: 'Nothing was sent. This demo does not contact the studio or request a reply.',
      emailLabel: 'Email (optional)',
      live: {
        intro: 'Get in touch with the shop.',
        headingA: 'Contact the',
        headingB: 'shop.',
        email: 'Email',
        nameRequired: 'Enter your name.',
        emailRequired: 'Enter your email address.',
        limited: 'Too many messages were sent. Wait a minute and try again.',
        accepted: 'The shop received your message.'
      },
      eb: 'Contact',
      hA: 'Visit the',
      hB: 'studio.',
      hP: 'Come and choose your stems in person, or message us — we usually reply within the hour.',
      wa: 'WhatsApp',
      call: 'Call',
      mapL: 'The studio on the map',
      directions: 'Get directions',
      directionsTo: 'Directions to the studio (opens in a new tab)',
      fA: 'Send a message.',
      name: 'Name',
      phone: 'Mobile',
      phoneHint: 'We reply by text or WhatsApp. Leave an email instead if you prefer.',
      phoneErr: 'Enter a mobile like 0912 345 6789, or leave an email instead.',
      emailErr: 'Enter an email like name@example.com.',
      msg: 'Message',
      msgErr: 'Write a short message.',
      send: 'Send',
      okT: 'Message sent.',
      okP: 'We’ll reply by text or WhatsApp, usually within the hour during opening times.',
      labels: {
        instagram: 'Instagram',
        returnToForm: 'Return to form'
      },
      rowLabels: ['Address', 'Hours', 'Phone', 'WhatsApp', 'Instagram']
    },
    fa: {
      demoTitle: 'پیش‌نمایش آزمایشی کامل شد',
      demoBody: 'پیامی ارسال نشد. این نسخهٔ نمایشی با استودیو تماس نمی‌گیرد و پاسخی دریافت نمی‌شود.',
      emailLabel: 'ایمیل (اختیاری)',
      live: {
        intro: 'با فروشگاه تماس بگیرید.',
        headingA: 'تماس با',
        headingB: 'فروشگاه.',
        email: 'ایمیل',
        nameRequired: 'نام خود را وارد کنید.',
        emailRequired: 'نشانی ایمیل خود را وارد کنید.',
        limited: 'پیام‌های زیادی ارسال شده است. یک دقیقه صبر کنید و دوباره تلاش کنید.',
        accepted: 'فروشگاه پیام شما را دریافت کرد.'
      },
      eb: 'تماس',
      hA: 'به استودیو',
      hB: 'سر بزنید.',
      hP: 'حضوری بیایید و گل‌هایتان را انتخاب کنید، یا پیام بدهید — معمولاً ظرف یک ساعت پاسخ می‌دهیم.',
      wa: 'واتساپ',
      call: 'تماس',
      mapL: 'استودیو روی نقشه',
      directions: 'مسیریابی',
      directionsTo: 'مسیریابی تا استودیو (در زبانه تازه باز می‌شود)',
      fA: 'پیام بفرستید.',
      name: 'نام',
      phone: 'موبایل',
      phoneHint: 'با پیامک یا واتساپ پاسخ می‌دهیم. اگر ترجیح می‌دهید، به‌جایش ایمیل بگذارید.',
      phoneErr: 'شماره موبایل را مثل ۰۹۱۲۳۴۵۶۷۸۹ وارد کنید، یا به‌جایش ایمیل بگذارید.',
      emailErr: 'ایمیل را مثل name@example.com وارد کنید.',
      msg: 'پیام',
      msgErr: 'یک پیام کوتاه بنویسید.',
      send: 'ارسال',
      okT: 'پیام ارسال شد.',
      okP: 'معمولاً در ساعات کاری ظرف یک ساعت با پیامک یا واتساپ پاسخ می‌دهیم.',
      labels: {
        instagram: 'اینستاگرام',
        returnToForm: 'بازگشت به فرم'
      },
      rowLabels: ['آدرس', 'ساعت کاری', 'تلفن', 'واتساپ', 'اینستاگرام']
    }
  }[vfCopyLanguage(S.lang, S.localeSettings)];
}
