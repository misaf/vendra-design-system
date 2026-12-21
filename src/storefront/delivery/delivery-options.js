import {vfCopyLanguage} from '../store/store-config.js';
import {vfDeliveryCutoff} from './delivery-copy.js';
import {vfDeliveryDays, vfDeliverySlots} from './delivery-schedule.js';
import {vfZone} from './delivery-zones.js';
import {vfDayMonth, vfDayName, vfSlotLabel} from './time.js';

const copy = {
  en: {soldOut: 'Sold out', pastCutoff: 'Order by {time}', slotClosed: 'Closed'},
  fa: {soldOut: 'تکمیل', pastCutoff: 'سفارش تا {time}', slotClosed: 'بسته'}
};

export function vfDeliveryOptions({zone, date, now, lines, lang, localeSettings}) {
  const messages = copy[vfCopyLanguage(lang, localeSettings)];
  const fa = lang.split('-')[0] === 'fa';
  return {
    days: vfDeliveryDays(zone, now, lines).map(day => ({
      label: vfDayName(day, lang),
      desc: day.soldOut
        ? messages.soldOut
        : day.pastCutoff
          ? messages.pastCutoff.replace('{time}', vfDeliveryCutoff(vfZone(zone), fa))
          : day.noOpenSlots
            ? messages.slotClosed
            : vfDayMonth(day.date, lang),
      value: day.iso,
      off: day.soldOut || day.pastCutoff || day.noOpenSlots
    })),
    slots: vfDeliverySlots(date, now).map(({start, end, closed}) => ({
      label: vfSlotLabel(start, end, fa),
      desc: closed ? messages.slotClosed : undefined,
      value: String(start),
      off: closed
    }))
  };
}
