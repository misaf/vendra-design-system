import {imageFromApi} from '../../storefront/catalog/product-api.js';
import {laravelDeadline, type LaravelHttp} from './laravel-http.ts';
import {isRecord, VendraApiError} from './laravel/errors.mjs';

const owners = {
  article: '/api/content/blog-posts/',
  category: '/api/catalog/product-categories/',
  product: '/api/catalog/products/'
} as const;
type MediaOwner = keyof typeof owners;
const imageTypes = new Set(['image/avif', 'image/gif', 'image/jpeg', 'image/png', 'image/webp']);
const maxBytes = 20 * 1024 * 1024;
const variantKey = /^(?:(?:avif|webp|jpeg|png) )?[1-9]\d{0,4}$/;

export function publicRecordId(value: unknown): number | undefined {
  if (typeof value === 'string' && /^[1-9]\d{0,15}$/.test(value)) value = Number(value);
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

export function publicMediaId(reference: unknown): number | undefined {
  if (isRecord(reference)) {
    return publicRecordId(reference._id ?? reference.id) ?? publicMediaId(reference['@id']);
  }
  return typeof reference === 'string'
    ? publicRecordId(/\/api\/content\/multimedia\/([1-9]\d*)$/.exec(reference)?.[1])
    : undefined;
}

function variants(media: Record<string, unknown>, owner: MediaOwner) {
  const values = new Map<string, string>();
  if (isRecord(media.responsiveImages)) {
    for (const [key, url] of Object.entries(media.responsiveImages)) {
      if (variantKey.test(key) && typeof url === 'string') values.set(key, url);
    }
  }
  if (owner !== 'article' && Array.isArray(media.imageCandidates)) {
    const kind = owner === 'category' ? 'category-square' : 'counter-display';
    for (const candidate of media.imageCandidates) {
      if (!isRecord(candidate) || candidate.kind !== kind || typeof candidate.url !== 'string')
        continue;
      const width = String(candidate.width);
      if (/^[1-9]\d{0,4}$/.test(width)) values.set(width, candidate.url);
    }
  }
  return values;
}

/** Resolve a Laravel public-disk URL against the configured backend. Keep the storage path only. */
export function publicStorageUrl(apiBase: string, value: unknown) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const base = new URL(apiBase.replace(/\/?$/, '/'));
    const url = new URL(value, base);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    const directory = base.pathname + 'storage/';
    if (!url.pathname.startsWith(directory) && !url.pathname.startsWith('/storage/')) return null;
    const path = decodeURIComponent(url.pathname);
    if (path.includes('\\') || path.split('/').some(part => part === '.' || part === '..'))
      return null;
    if (/%(?:00|2f|5c|25)/i.test(url.pathname) || /[\u0000-\u001f]/.test(path)) return null;
    return new URL(base.origin + url.pathname);
  } catch {
    return null;
  }
}

export function publicMediaPhoto(
  owner: MediaOwner,
  record: unknown,
  media: unknown,
  {apiBase, alt}: {apiBase: string; alt: string}
) {
  const id = publicRecordId(record);
  const mediaId = publicMediaId(media);
  if (!id || !mediaId) return null;
  const data = isRecord(media) ? media : {};
  if (
    (typeof data.mimeType === 'string' && !imageTypes.has(data.mimeType)) ||
    ('url' in data && !publicStorageUrl(apiBase, data.url))
  )
    return null;

  const base = process.env.NEXT_PUBLIC_VF_BASE_PATH || '';
  const query = new URLSearchParams({owner, record: String(id), media: String(mediaId)});
  const url = base + '/api/storefront-media/?' + query;
  const responsiveImages = Object.fromEntries(
    [...variants(data, owner)]
      .filter(([, candidate]) => publicStorageUrl(apiBase, candidate))
      .map(([key]) => [key, url + '&variant=' + encodeURIComponent(key)])
  );
  const customProperties = isRecord(data.customProperties) ? {...data.customProperties} : {};
  if (
    typeof customProperties.placeholder !== 'string' ||
    !/^data:image\/(?:avif|gif|jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(
      customProperties.placeholder
    )
  )
    delete customProperties.placeholder;
  return {
    ...imageFromApi({id: mediaId, url, responsiveImages, customProperties}),
    src: url,
    alt,
    fallbackSrc: base + '/assets/placeholder.svg'
  };
}

type MediaRecord = Record<string, unknown> & {id: number};

export async function readPublicRecordMedia(
  http: LaravelHttp,
  owner: MediaOwner,
  id: number,
  signal?: AbortSignal
): Promise<MediaRecord[]> {
  const result = await http.request(owners[owner] + id + '?include=multimedia', {
    headers: {Accept: 'application/vnd.api+json'},
    signal
  });
  if (!isRecord(result)) return [];
  const primary = isRecord(result.data) ? result.data : null;
  if (!primary || !isRecord(primary.attributes)) return [];
  const attributes = primary.attributes;
  if (
    publicRecordId(attributes._id ?? attributes.id) !== id ||
    (owner !== 'product' && attributes.active !== true) ||
    attributes.active === false
  )
    return [];

  const relationships = primary.relationships;
  const multimedia = isRecord(relationships) ? relationships.multimedia : null;
  const relationship = isRecord(multimedia) ? multimedia.data : null;
  if (!Array.isArray(relationship) || !Array.isArray(result.included)) return [];
  const included = new Map(
    result.included
      .filter(item => item?.type === 'Multimedia')
      .map(item => [item.id, item.attributes])
  );
  return relationship.flatMap(reference => {
    if (reference?.type !== 'Multimedia') return [];
    const resource = included.get(reference.id);
    const mediaId = publicMediaId(reference.id);
    return mediaId && isRecord(resource) && publicRecordId(resource._id ?? resource.id) === mediaId
      ? [{...resource, id: mediaId}]
      : [];
  });
}

function boundedBody(body: ReadableStream<Uint8Array>) {
  let total = 0;
  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        total += chunk.byteLength;
        if (total > maxBytes)
          controller.error(new Error('Media exceeds the storefront size limit'));
        else controller.enqueue(chunk);
      }
    })
  );
}

export async function servePublicMedia(
  http: LaravelHttp,
  apiBase: string,
  query: URLSearchParams,
  fetchImage = fetch
) {
  const owner = query.get('owner');
  const id = publicRecordId(query.get('record'));
  const mediaId = publicRecordId(query.get('media'));
  const variant = query.get('variant');
  const missing = () => new Response(null, {status: 404, headers: {'Cache-Control': 'no-store'}});
  if (
    !owner ||
    !Object.hasOwn(owners, owner) ||
    !id ||
    !mediaId ||
    (variant && !variantKey.test(variant))
  )
    return missing();
  const kind = owner as MediaOwner;
  const signal = laravelDeadline();

  try {
    const record = (await readPublicRecordMedia(http, kind, id, signal)).find(
      item => item.id === mediaId
    );
    if (!record || typeof record.mimeType !== 'string' || !imageTypes.has(record.mimeType))
      return missing();
    const src = publicStorageUrl(
      apiBase,
      variant ? variants(record, kind).get(variant) : record.url
    );
    if (!src) return missing();
    const upstream = await fetchImage(src, {
      signal,
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error'
    });
    const mime = upstream.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
    if (
      !upstream.ok ||
      !upstream.body ||
      !mime ||
      !imageTypes.has(mime) ||
      Number(upstream.headers.get('Content-Length')) > maxBytes
    ) {
      await upstream.body?.cancel();
      return missing();
    }
    return new Response(boundedBody(upstream.body), {
      headers: {
        'Content-Type': mime,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch (error) {
    if (error instanceof VendraApiError && [401, 403, 404].includes(error.status ?? 0))
      return missing();
    return new Response(null, {status: 502, headers: {'Cache-Control': 'no-store'}});
  }
}
