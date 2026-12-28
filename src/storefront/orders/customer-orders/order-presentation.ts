import {vfRoutePath} from '../../shell/routing.js';
import {vfLocale} from '../../store/store-config.js';
import type {StorefrontLocaleSettings} from '../../store/locale-settings.js';
import {formatLaravelOrderMoney} from '../../pricing/laravel-order-money.js';
import {liveOrderStatus} from '../order-status.js';
import type {OrderCard, OrderProgress, OrderSummary, OrderTone} from '../order-contract.ts';

const statusTone: Record<string, OrderTone> = {
  pending: 'warning',
  confirmed: 'info',
  completed: 'success',
  cancelled: 'danger'
};
const milestones = ['pending', 'confirmed', 'completed'];

export function ownedOrderHref(lang: string, id: number) {
  return vfRoutePath({lang, view: 'track'}) + '?' + new URLSearchParams({order: String(id)});
}

export function orderTone(status: string): OrderTone {
  return Object.hasOwn(statusTone, status) ? statusTone[status] : 'neutral';
}

export function orderDate(value: string | null, lang: string, settings?: StorefrontLocaleSettings) {
  return value
    ? new Intl.DateTimeFormat(vfLocale(lang, settings).tag, {
        dateStyle: 'medium',
        timeZone: 'UTC'
      }).format(new Date(value))
    : null;
}

export function orderProgress(
  status: string,
  lang: string,
  settings?: StorefrontLocaleSettings
): OrderProgress | null {
  const current = milestones.indexOf(status);
  if (current < 0) return null;
  return {
    steps: milestones.map(status => ({label: liveOrderStatus(status, lang, settings)})),
    current,
    status: status === 'completed' ? 'done' : 'active'
  };
}

export function orderCard(
  order: OrderSummary,
  lang: string,
  settings: StorefrontLocaleSettings | undefined,
  view: string
): OrderCard {
  return {
    key: order.id,
    id: order.number,
    status: liveOrderStatus(order.status, lang, settings),
    tone: orderTone(order.status),
    meta: orderDate(order.placedAt, lang, settings) ?? undefined,
    total: formatLaravelOrderMoney(order.totalAmount, order.currencyCode, lang, settings),
    href: ownedOrderHref(lang, order.id),
    cta: view,
    ctaLabel: view + ' ' + order.number
  };
}
