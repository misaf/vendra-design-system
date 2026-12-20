export const recentProductLimit = 8;

export function recentProductTokens(values) {
  if (!Array.isArray(values)) return [];
  return [
    ...new Set(
      values.filter(token => typeof token === 'string' && token.length > 0 && token.length <= 255)
    )
  ].slice(0, recentProductLimit);
}
