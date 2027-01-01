// @ts-check
/**
 * Live bounds use the store's integer minor units, including explicit zero.
 * @param {unknown} minimum
 * @param {unknown} maximum
 */
export function livePriceBounds(minimum, maximum) {
  /** @param {unknown} value */
  const bound = value => {
    const number = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
    return typeof number === 'number' && Number.isSafeInteger(number) && number >= 0
      ? number
      : undefined;
  };
  const min = bound(minimum);
  const max = bound(maximum);
  return min !== undefined && max !== undefined && min > max
    ? {min: undefined, max: undefined}
    : {min, max};
}
