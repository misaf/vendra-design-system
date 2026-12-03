// Shared localized delivery-window text. Parameters are the chosen start/end hours.
import {VF_SLOTS} from './delivery-schedule.js';
import {VF_FA_DIGITS, vfSeparator} from '../pricing/formatting.js';
import {dates} from '../../design-system/utils/dates.js';
import {vfLocale, vfLocalize} from '../store/store-config.js';
export function vfSlotLabel(start, end, fa) {
  return fa
    ? '\u2068' + VF_FA_DIGITS(start) + ':۰۰\u2069 تا \u2068' + VF_FA_DIGITS(end) + ':۰۰\u2069'
    : start + ':00–' + end + ':00';
}

function vfDeliveryWeekday(date, locale) {
  return new Intl.DateTimeFormat(locale.tag, {
    weekday: locale.code === 'fa' ? 'long' : 'short'
  }).format(date);
}

// "Today", "Tomorrow" or the weekday, for delivery day choices.
export function vfDayName(day, lang) {
  const locale = vfLocale(lang);
  if (day.offset === 0) return vfLocalize({en: 'Today', fa: 'امروز', ar: 'اليوم'}, lang);
  if (day.offset === 1) return vfLocalize({en: 'Tomorrow', fa: 'فردا', ar: 'غدًا'}, lang);
  return vfDeliveryWeekday(day.date, locale);
}

// "5 October" or «۱۴ مهر».
export function vfDayMonth(date, lang) {
  const {tag, calendar, digits} = vfLocale(lang);
  // Keep the day-first style for the existing English storefront.
  const dateTag = lang === 'en' && tag === 'en-US' ? 'en-GB' : tag;
  return new Intl.DateTimeFormat(dateTag, {
    calendar,
    numberingSystem: digits,
    day: 'numeric',
    month: 'long'
  }).format(date);
}

// When an order arrives: «سه‌شنبه، ۱۴ مهر، ۱۲:۰۰ تا ۱۶:۰۰» / "Tue 6 October · 12:00–16:00".
export function vfDeliveryWhen(delivery, lang) {
  if (delivery.slot == null) return '';
  const locale = vfLocale(lang);
  const fa = locale.code === 'fa';
  const end = (VF_SLOTS.find(slot => slot.start === delivery.slot) || VF_SLOTS[1]).end;
  const slot = vfSlotLabel(delivery.slot, end, fa);
  if (!delivery.date) return slot;
  const date = dates.fromIso(delivery.date);
  const weekday = vfDeliveryWeekday(date, locale);
  return weekday + (fa ? '، ' : ' ') + vfDayMonth(date, lang) + vfSeparator(fa) + slot;
}
