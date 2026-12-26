export const recentProductLimit = 8;

export function recentProductTokens(values) {
  if (!Array.isArray(values)) return [];
  return [
    ...new Set(
      values.filter(token => typeof token === 'string' && token.length > 0 && token.length <= 255)
    )
  ].slice(0, recentProductLimit);
}

/** Only normalized public cards for the requested tokens may populate the recent strip. */
export function recentProductCards(values, tokens) {
  if (!Array.isArray(values)) return [];
  const remaining = new Set(tokens);
  return values
    .filter(product => {
      if (
        !product ||
        !remaining.has(product.id) ||
        typeof product.name !== 'string' ||
        typeof product.price !== 'string' ||
        !Array.isArray(product.images)
      )
        return false;
      if (product.images.some(image => !image || typeof image.src !== 'string')) return false;
      if (product.stock && !['in', 'out', 'low', 'soon'].includes(product.stock.status))
        return false;
      remaining.delete(product.id);
      return true;
    })
    .slice(0, 4);
}
