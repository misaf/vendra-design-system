import {vfLocalize} from '../../store/store-config.js';

const labels = {
  en: {
    history: 'Order history',
    tracking: 'Order details',
    progress: 'Order status',
    done: 'Complete',
    item: 'Item',
    empty: 'You haven’t placed any orders yet.',
    choose: 'Choose an order from your account to see its status.',
    guest: 'Sign in to see your orders.',
    signIn: 'Sign in',
    account: 'Back to account',
    loading: 'Loading orders…',
    unavailable: 'We couldn’t load your orders.',
    missing: 'This order is unavailable.',
    retry: 'Try again',
    previous: 'Previous page',
    next: 'Next page',
    view: 'View order',
    placed: 'Placed',
    status: 'Status',
    items: 'Items',
    subtotal: 'Items subtotal',
    delivery: 'Delivery fee',
    scheduled: 'Scheduled delivery',
    total: 'Total'
  },
  fa: {
    history: 'سفارش‌های من',
    tracking: 'جزئیات سفارش',
    progress: 'وضعیت سفارش',
    done: 'انجام‌شده',
    item: 'کالا',
    empty: 'هنوز سفارشی ثبت نکرده‌اید.',
    choose: 'برای مشاهده وضعیت، سفارشی را از حساب خود انتخاب کنید.',
    guest: 'برای مشاهده سفارش‌ها وارد حساب خود شوید.',
    signIn: 'ورود',
    account: 'بازگشت به حساب',
    loading: 'در حال بارگیری سفارش‌ها…',
    unavailable: 'سفارش‌ها بارگیری نشدند.',
    missing: 'این سفارش در دسترس نیست.',
    retry: 'دوباره تلاش کنید',
    previous: 'صفحهٔ قبل',
    next: 'صفحهٔ بعد',
    view: 'مشاهدهٔ سفارش',
    placed: 'تاریخ ثبت',
    status: 'وضعیت',
    items: 'اقلام سفارش',
    subtotal: 'جمع اقلام',
    delivery: 'هزینهٔ ارسال',
    scheduled: 'تاریخ برنامه‌ریزی‌شدهٔ ارسال',
    total: 'مبلغ کل'
  }
};

export function liveOrdersCopy(lang, settings) {
  return vfLocalize(labels, lang, settings);
}
