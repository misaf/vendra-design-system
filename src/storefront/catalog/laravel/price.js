// @ts-check

/** @param {unknown} price @returns {import('../product.js').CatalogPrice | null} */
export function currentProductPrice(price) {
  if (!price || typeof price !== 'object' || !('amount' in price) || !('currency' in price))
    return null;
  const {amount, currency} = price;
  if (
    typeof amount !== 'number' ||
    !Number.isFinite(amount) ||
    amount < 0 ||
    typeof currency !== 'string' ||
    !/^[A-Z]{3}$/.test(currency)
  )
    return null;
  return {amount, currency};
}

/** @param {unknown} value */
export function productPriceReferenceId(value) {
  const match = typeof value === 'string' && value.match(/\/api\/catalog\/product-prices\/(\d+)$/);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** @param {unknown} value @returns {import('../catalog-contract.ts').CatalogPriceRange | undefined} */
export function catalogPriceRange(value) {
  const price = currentProductPrice(value);
  if (
    !price ||
    price.amount <= 0 ||
    !value ||
    typeof value !== 'object' ||
    !('minorAmount' in value)
  )
    return undefined;
  const max = value.minorAmount;
  if (typeof max !== 'number' || !Number.isSafeInteger(max) || max <= 0) return undefined;
  // Laravel returns both denominations of the same price. Validate the decimal scale.
  const minorUnitsPerMajor = Math.round(max / price.amount);
  if (
    ![1, 10, 100, 1000, 10000].includes(minorUnitsPerMajor) ||
    max / minorUnitsPerMajor !== price.amount
  )
    return undefined;
  return {max, step: 1, currency: price.currency, minorUnitsPerMajor};
}
