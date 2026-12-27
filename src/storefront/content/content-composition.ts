import type {ContentResult} from './content-contract.ts';

/** A public route never fills an absent, failed or unsupported read from sample content. */
export function contentComposition<T>(
  result: ContentResult<T> | undefined,
  live: boolean | undefined,
  sample: () => ContentResult<T>
): ContentResult<T> {
  return result ?? (live ? {kind: 'unavailable'} : sample());
}

/** Existing public configuration does not expose authoritative policy/wedding references. */
export function unsupportedPublicContent(): ContentResult<never> {
  return {kind: 'unsupported'};
}
