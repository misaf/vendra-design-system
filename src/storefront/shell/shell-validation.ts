import type {NavigationCategory, TrustSeal} from './shell-contract.ts';
import {vfLiveRouteSegment} from './routing.js';

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new TypeError('Expected a shell resource object');
  return value as Record<string, unknown>;
}

function localized(value: unknown, slug = false): Record<string, string> {
  return Object.fromEntries(
    Object.entries(record(value)).filter(
      ([key, text]) =>
        /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(key) &&
        typeof text === 'string' &&
        text.trim() !== '' &&
        (!slug || vfLiveRouteSegment(text))
    )
  ) as Record<string, string>;
}

export function navigationCategories(value: unknown): NavigationCategory[] {
  if (!Array.isArray(value)) throw new TypeError('Invalid navigation category collection');
  return value.flatMap(item => {
    const category = record(item);
    if (category.active === false) return [];
    const name = localized(category.name);
    const slug = localized(category.slug, true);
    return Object.keys(name).length && Object.keys(slug).length ? [{name, slug}] : [];
  });
}

function publicHttpUrl(value: unknown): string | null {
  if (
    typeof value !== 'string' ||
    value.trim() !== value ||
    !/^https?:\/\//i.test(value) ||
    /[\p{Cc}]/u.test(value)
  )
    return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) &&
      url.hostname &&
      !url.username &&
      !url.password
      ? value
      : null;
  } catch {
    return null;
  }
}

export function storefrontTrustSeals(value: unknown): TrustSeal[] {
  const settings = record(value);
  if (!Array.isArray(settings.trustSeals)) throw new TypeError('Invalid storefront trust seals');
  return settings.trustSeals.flatMap(item => {
    const seal = record(item);
    const kind = seal.kind;
    const href = publicHttpUrl(seal.verificationUrl);
    const image = publicHttpUrl(seal.imageUrl);
    if (typeof kind !== 'string' || !/^[a-z0-9_-]{1,64}$/i.test(kind) || !href || !image) return [];
    return [{kind, href, image}];
  });
}
