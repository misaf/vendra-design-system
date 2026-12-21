export function countBagItems(lines: unknown) {
  if (!Array.isArray(lines)) return null;
  let count = 0;
  for (const line of lines) {
    const quantity: unknown = line?.quantity;
    if (typeof quantity !== 'number' || !Number.isSafeInteger(quantity) || quantity <= 0)
      return null;
    count += quantity;
  }
  return Number.isSafeInteger(count) ? count : null;
}
