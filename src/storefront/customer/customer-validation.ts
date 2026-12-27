import type {PublicCustomerIdentity, SavedItem, WishlistSnapshot} from './customer-contract.ts';
import type {CatalogProduct} from '../catalog/catalog-contract.ts';
import {vfLiveRouteSegment} from '../shell/routing.js';

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function positiveId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}
function validExpiry(value: unknown): value is string {
  return typeof value === 'string' && Date.parse(value) > Date.now();
}
export function decodeCustomerIdentity(value: unknown): PublicCustomerIdentity | null {
  if (
    !record(value) ||
    !positiveId(value.id) ||
    typeof value.email !== 'string' ||
    !value.email.trim() ||
    !validExpiry(value.expiresAt)
  )
    return null;
  return {id: value.id, email: value.email, expiresAt: value.expiresAt};
}
export function decodeSavedItem(value: unknown): SavedItem | null {
  return record(value) && positiveId(value.id) && positiveId(value.sellableId)
    ? {id: value.id, sellableId: value.sellableId}
    : null;
}
function validStock(value: unknown) {
  return (
    value === undefined ||
    (record(value) &&
      (value.status === 'in' ||
        value.status === 'out' ||
        (value.status === 'low' && positiveId(value.count)) ||
        (value.status === 'soon' &&
          (value.date === null ||
            (typeof value.date === 'string' && Number.isFinite(Date.parse(value.date)))))))
  );
}
function rootedMedia(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !/[\\\u0000-\u0020]/.test(value)
  );
}
function srcSet(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.split(',').every(candidate => {
      const [url, width, ...extra] = candidate.trim().split(/\s+/);
      return rootedMedia(url) && /^[1-9]\d*w$/.test(width) && !extra.length;
    })
  );
}
function decodePhoto(image: unknown) {
  if (!record(image) || !rootedMedia(image.src)) return [];
  return [
    {
      src: image.src,
      ...(rootedMedia(image.fallbackSrc) ? {fallbackSrc: image.fallbackSrc} : {}),
      ...(srcSet(image.srcSet) ? {srcSet: image.srcSet} : {}),
      ...(Array.isArray(image.sources)
        ? {
            sources: image.sources.flatMap(source =>
              record(source) &&
              ['image/webp', 'image/avif'].includes(String(source.type)) &&
              srcSet(source.srcSet)
                ? [{type: String(source.type), srcSet: source.srcSet}]
                : []
            )
          }
        : {}),
      ...(positiveId(image.width) && positiveId(image.height)
        ? {width: image.width, height: image.height}
        : {}),
      ...(typeof image.placeholder === 'string' &&
      /^data:image\/(avif|gif|jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image.placeholder)
        ? {placeholder: image.placeholder}
        : {}),
      ...(typeof image.alt === 'string' ? {alt: image.alt} : {})
    }
  ];
}
function decodeCard(value: unknown, id: number): CatalogProduct | null {
  if (
    !record(value) ||
    value.laravelId !== id ||
    typeof value.id !== 'string' ||
    !vfLiveRouteSegment(value.id) ||
    typeof value.name !== 'string' ||
    !value.name.trim() ||
    typeof value.price !== 'string' ||
    !Array.isArray(value.images) ||
    !validStock(value.stock)
  )
    return null;
  if (value.nameKind !== undefined && value.nameKind !== 'title' && value.nameKind !== 'identifier')
    return null;
  // Public product images have already been projected to the storefront media endpoint.
  const images = value.images.flatMap(decodePhoto);
  return {
    id: value.id,
    laravelId: id,
    name: value.name,
    price: value.price,
    images,
    nameKind: value.nameKind as CatalogProduct['nameKind'],
    stock: value.stock as CatalogProduct['stock']
  };
}
export function decodeWishlist(value: unknown): WishlistSnapshot | null {
  if (
    !record(value) ||
    !positiveId(value.customerId) ||
    !validExpiry(value.expiresAt) ||
    !Array.isArray(value.items)
  )
    return null;
  const items: SavedItem[] = [];
  const ids = new Set<number>(),
    productsSeen = new Set<number>();
  for (const entry of value.items) {
    const item = decodeSavedItem(entry);
    if (!item || ids.has(item.id) || productsSeen.has(item.sellableId)) return null;
    ids.add(item.id);
    productsSeen.add(item.sellableId);
    items.push(item);
  }
  if (value.products !== undefined && !record(value.products)) return null;
  const products: Record<number, CatalogProduct> = {};
  if (record(value.products))
    for (const item of items) {
      const card = decodeCard(value.products[item.sellableId], item.sellableId);
      if (card) products[item.sellableId] = card;
    }
  return {
    customerId: value.customerId,
    expiresAt: value.expiresAt,
    items,
    ...(value.products !== undefined ? {products} : {})
  };
}
