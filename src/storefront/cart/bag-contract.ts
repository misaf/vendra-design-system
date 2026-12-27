export type BagLine = {
  productId: number;
  quantity: number;
  name: Record<string, string>;
  unitAmount: number | null;
};

export type Bag = {
  customerId: number;
  expiresAt: string;
  lines: BagLine[];
  currencyCode: string;
  linesAmount: number;
  bankTransfer: boolean;
};

// Common presentation supplied by the demo and public cart adapters.
export type BagItemPresentation<Image = unknown> = {
  id?: string | number;
  image?: Image;
  name: string;
  nameKind?: 'title' | 'identifier';
  meta?: string;
  note?: string;
  price: string;
  qty: number;
  quantityMax?: number;
  busy?: boolean;
  unavailable?: boolean;
  unavailableLabel?: string;
  priceNotice?: string;
  stockWarning?: string;
  setQty?: (quantity: number) => void;
  remove?: () => void;
};

export type BagNavigationAction<Event = unknown> = {
  visible: boolean;
  label?: string;
  href?: string;
  onClick?: (event: Event) => void;
  disabled?: boolean;
};

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
export const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
const money = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

export function decodeBag(value: unknown): Bag | null {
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
