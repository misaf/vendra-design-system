import {vfLocalize} from '../store/store-config.js';

const labels = {
  en: {
    pending: 'Pending',
    confirmed: 'Confirmed',
    completed: 'Completed',
    cancelled: 'Cancelled',
    unknown: 'Status unavailable'
  },
  fa: {
    pending: 'در انتظار',
    confirmed: 'تأیید شده',
    completed: 'تکمیل شده',
    cancelled: 'لغو شده',
    unknown: 'وضعیت در دسترس نیست'
  },
  ar: {
    pending: 'قيد الانتظار',
    confirmed: 'مؤكد',
    completed: 'مكتمل',
    cancelled: 'ملغى',
    unknown: 'الحالة غير متاحة'
  }
};

export function liveOrderStatus(status, locale, settings) {
  const copy = vfLocalize(labels, locale, settings);
  return Object.hasOwn(copy, status) ? copy[status] : copy.unknown;
}
