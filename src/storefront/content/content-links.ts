/** Only explicit HTTP(S) links and same-origin rooted paths are public content links. */
export function publicContentLink(value: unknown): string | undefined {
  if (typeof value !== 'string' || value !== value.trim() || /[\u0000-\u0020\u007f\\]/.test(value))
    return undefined;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  if (!/^https?:\/\//i.test(value)) return undefined;
  try {
    const url = new URL(value);
    if (url.hostname && !url.username && !url.password) return url.href;
  } catch {
    return undefined;
  }
  return undefined;
}
