import type {Bag, BagLine} from '../../cart/laravel/live-bag.ts';
import {readLiveBag, writeLiveBag} from '../../cart/laravel/live-bag.ts';

export type PurchaseOutcome =
  | {kind: 'confirmed'; bag: Bag; line: BagLine & {unitAmount: number}; existing: boolean}
  | {kind: 'guest' | 'invalid' | 'failed'};

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
const money = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

export function decodePurchaseBag(value: unknown): Bag | null {
  if (
    !record(value) ||
    !positive(value.customerId) ||
    typeof value.expiresAt !== 'string' ||
    !Number.isFinite(Date.parse(value.expiresAt)) ||
    Date.parse(value.expiresAt) <= Date.now() ||
    !Array.isArray(value.lines) ||
    typeof value.currencyCode !== 'string' ||
    !/^[A-Z]{3}$/.test(value.currencyCode) ||
    !money(value.linesAmount) ||
    typeof value.bankTransfer !== 'boolean'
  )
    return null;
  const lines: BagLine[] = [];
  const ids = new Set<number>();
  for (const line of value.lines) {
    if (
      !record(line) ||
      !positive(line.productId) ||
      !positive(line.quantity) ||
      line.quantity > 99 ||
      ids.has(line.productId) ||
      (line.unitAmount !== null && !money(line.unitAmount)) ||
      (!record(line.name) && !(Array.isArray(line.name) && line.name.length === 0))
    )
      return null;
    ids.add(line.productId);
    const name = Object.fromEntries(
      Object.entries(line.name).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string'
      )
    );
    lines.push({
      productId: line.productId,
      quantity: line.quantity,
      unitAmount: money(line.unitAmount) ? line.unitAmount : null,
      name
    });
  }
  const amount = lines.reduce((sum, line) => sum + line.quantity * (line.unitAmount ?? 0), 0);
  if (!money(amount) || amount !== value.linesAmount) return null;
  return {
    customerId: value.customerId,
    expiresAt: value.expiresAt,
    currencyCode: value.currencyCode,
    linesAmount: value.linesAmount,
    bankTransfer: value.bankTransfer,
    lines
  };
}

export async function addPublicProduct(
  productId: number,
  quantity: number,
  reads = readLiveBag,
  writes = writeLiveBag
): Promise<PurchaseOutcome> {
  if (!positive(productId) || !positive(quantity) || quantity > 99) return {kind: 'invalid'};
  try {
    const session = await reads();
    if (session.status === 401) return {kind: 'guest'};
    if (!session.ok) return {kind: 'failed'};
    const before = decodePurchaseBag(await session.json());
    if (!before) return {kind: 'failed'};
    const existing = before.lines.find(line => line.productId === productId);
    if (existing)
      return existing.unitAmount === null
        ? {kind: 'invalid'}
        : {
            kind: 'confirmed',
            bag: before,
            line: {...existing, unitAmount: existing.unitAmount},
            existing: true
          };
    const response = await writes({customerId: before.customerId, productId, quantity, add: true});
    if (response.status === 401) return {kind: 'guest'};
    if (response.status === 422) return {kind: 'invalid'};
    if (!response.ok) return {kind: 'failed'};
    const bag = decodePurchaseBag(await response.json());
    if (!bag || bag.customerId !== before.customerId) return {kind: 'failed'};
    const line = bag.lines.find(item => item.productId === productId);
    if (!line || line.unitAmount === null) return {kind: 'invalid'};
    return {
      kind: 'confirmed',
      bag,
      line: {...line, unitAmount: line.unitAmount},
      existing: line.quantity !== quantity
    };
  } catch {
    return {kind: 'failed'};
  }
}
