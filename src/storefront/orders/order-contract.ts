export type OrderSummary = {
  id: number;
  number: string;
  status: string;
  currencyCode: string;
  totalAmount: number;
  placedAt: string | null;
};

export type OrderLine = {
  id: number;
  name: string;
  quantity: number;
  lineAmount: number;
};

export type OrderDetail = OrderSummary & {
  itemsAmount: number;
  deliveryAmount: number;
  scheduledDeliveryDate: string | null;
  lines: OrderLine[];
};

type OrderScope = {customerId: number; expiresAt: string};
export type OrderHistory = OrderScope & {orders: OrderSummary[]; hasNext: boolean};
export type OwnedOrder = OrderScope & {order: OrderDetail};

export type OrderTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent' | 'solid';

export type OrderCard = {
  key?: string | number;
  id: string;
  status: string;
  tone: OrderTone;
  meta?: string;
  total: string;
  href: string;
  cta: string;
  ctaLabel?: string;
};

export type OrderProgress = {
  steps: {label: string; time?: string}[];
  current: number;
  status: 'active' | 'done' | 'cancelled';
};

export type OrderDetailRow<Display = string> = {icon?: string; label: Display; value: Display};

export type OrderConfirmationPresentation<Display = string> = {
  progress: {
    steps: {label: Display; number?: string}[];
    current: number;
    labels: {region?: string; done?: string};
    formatNumber?: (value: number) => string;
    captionFormat?: (number: string, total: string, label: Display) => Display;
  } | null;
  heading: {eyebrow?: Display; title: Display; accent?: Display; body?: Display};
  status: string;
  rows: (OrderDetailRow<Display> | false | null)[];
  account: {visible: boolean; title?: string; body?: string; label?: string; href?: string};
  links: {track?: {href: string; label: string} | null; shop: {href: string; label: string}};
};

export type OrderRead<T> =
  | {kind: 'loading' | 'guest' | 'missing' | 'error'}
  | {kind: 'ready'; data: T};

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function positive(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function amount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function nullableDate(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && Number.isFinite(Date.parse(value)));
}

export function orderResourceId(value: string | null) {
  if (value === null || !/^[1-9]\d*$/.test(value)) return null;
  const number = Number(value);
  return positive(number) ? number : null;
}

export function decodeOrderSummary(value: unknown): OrderSummary | null {
  if (
    !record(value) ||
    !positive(value.id) ||
    typeof value.number !== 'string' ||
    !value.number.trim() ||
    typeof value.status !== 'string' ||
    !value.status.trim() ||
    typeof value.currencyCode !== 'string' ||
    !/^[A-Z]{3}$/.test(value.currencyCode) ||
    !amount(value.totalAmount) ||
    !nullableDate(value.placedAt)
  )
    return null;
  return {
    id: value.id,
    number: value.number,
    status: value.status,
    currencyCode: value.currencyCode,
    totalAmount: value.totalAmount,
    placedAt: value.placedAt
  };
}

export function decodeOrderDetail(value: unknown): OrderDetail | null {
  const summary = decodeOrderSummary(value);
  if (
    !summary ||
    !record(value) ||
    !amount(value.itemsAmount) ||
    !amount(value.deliveryAmount) ||
    !nullableDate(value.scheduledDeliveryDate) ||
    (value.scheduledDeliveryDate !== null &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(value.scheduledDeliveryDate) ||
        new Date(value.scheduledDeliveryDate).toISOString().slice(0, 10) !==
          value.scheduledDeliveryDate)) ||
    !Array.isArray(value.lines)
  )
    return null;
  const ids = new Set<number>();
  const lines: OrderLine[] = [];
  for (const line of value.lines) {
    if (
      !record(line) ||
      !positive(line.id) ||
      ids.has(line.id) ||
      typeof line.name !== 'string' ||
      !positive(line.quantity) ||
      !amount(line.lineAmount)
    )
      return null;
    ids.add(line.id);
    lines.push({
      id: line.id,
      name: line.name,
      quantity: line.quantity,
      lineAmount: line.lineAmount
    });
  }
  return {
    ...summary,
    itemsAmount: value.itemsAmount,
    deliveryAmount: value.deliveryAmount,
    scheduledDeliveryDate: value.scheduledDeliveryDate,
    lines
  };
}

function decodeScope(value: unknown, customerId: number): OrderScope | null {
  if (
    !record(value) ||
    !positive(value.customerId) ||
    value.customerId !== customerId ||
    typeof value.expiresAt !== 'string' ||
    !(Date.parse(value.expiresAt) > Date.now())
  )
    return null;
  return {customerId, expiresAt: value.expiresAt};
}

export function decodeOrderHistory(value: unknown, customerId: number): OrderHistory | null {
  const scope = decodeScope(value, customerId);
  if (
    !scope ||
    !record(value) ||
    !Array.isArray(value.orders) ||
    typeof value.hasNext !== 'boolean'
  )
    return null;
  const ids = new Set<number>();
  const orders: OrderSummary[] = [];
  for (const item of value.orders) {
    const order = decodeOrderSummary(item);
    if (!order || ids.has(order.id)) return null;
    ids.add(order.id);
    orders.push(order);
  }
  return {...scope, orders, hasNext: value.hasNext};
}

export function decodeOwnedOrder(
  value: unknown,
  customerId: number,
  orderId: number
): OwnedOrder | null {
  const scope = decodeScope(value, customerId);
  if (!scope || !record(value)) return null;
  const order = decodeOrderDetail(value.order);
  return order?.id === orderId ? {...scope, order} : null;
}
