import {VF_PRODUCTS, vfProductId} from '../../catalog/catalog.js';
import {vfCustomerId} from '../account-data.js';

// The old vendra-saved-map can contain wishlist IDs from POST responses.
const KEY = 'vendra-saved-item-ids';
const OWNER_KEY = 'vendra-saved-map-owner';
const WISHLISTS = '/api/customers/wishlists';
const SAVED_ITEMS = '/api/customers/saved-items';

function productItems(wishlist) {
  if (!Array.isArray(wishlist?.items)) throw new Error('Invalid Laravel wishlist');
  return wishlist.items.filter(
    item =>
      item?.sellableType === 'product' &&
      Number.isSafeInteger(item.sellableId) &&
      item.sellableId > 0 &&
      Number.isSafeInteger(item.id) &&
      item.id > 0
  );
}

/** @typedef {{customerId: string, owns: () => boolean}} SavedRequestScope */

function currentSavedScope() {
  const customerId = vfCustomerId();
  return {customerId, owns: () => vfCustomerId() === customerId};
}

/**
 * @param {() => ReturnType<typeof import('../../../platform/browser/integrations/request.js').createRequest> | null} getLiveRequest
 */
export function createSavedItems(getLiveRequest) {
  const map = ({customerId}) => {
    try {
      const owner = localStorage.getItem(OWNER_KEY);
      if (owner != null && owner !== customerId) localStorage.removeItem(KEY);
      if (owner !== customerId) localStorage.setItem(OWNER_KEY, customerId);
      return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
    } catch {
      return {};
    }
  };
  const setMap = m => {
    try {
      localStorage.setItem(KEY, JSON.stringify(m));
    } catch {}
  };
  // Product slug -> numeric catalog id. Fill p.apiId when the catalog comes from GET /api/catalog/products.
  const pid = slug => {
    const p = VF_PRODUCTS.find(x => x.id === slug);
    return p && p.apiId;
  };
  // A quick Undo must wait for this product's removal before saving it again. Keep other
  // products independent, and let the next action proceed even if an earlier request failed.
  const savedWrites = new Map();
  const writeSaved = (slug, scope, change) => {
    const key = JSON.stringify([scope.customerId, slug]);
    const previous = savedWrites.get(key) || Promise.resolve();
    const next = previous.catch(() => {}).then(() => (scope.owns() ? change() : null));
    savedWrites.set(key, next);
    const clear = () => {
      if (savedWrites.get(key) === next) savedWrites.delete(key);
    };
    next.then(clear, clear);
    return next;
  };
  // POST /api/customers/saved-items  {sellableType, sellableId, metadata}
  const saveItem = (slug, scope = currentSavedScope()) =>
    writeSaved(slug, scope, async () => {
      const id = pid(slug);
      const request = getLiveRequest();
      if (!request || id == null) return null;
      map(scope);
      const r = await request('POST', SAVED_ITEMS, {
        sellableType: 'product',
        sellableId: id,
        metadata: {
          slug
        }
      });
      if (!scope.owns()) return null;
      // Laravel returns the default wishlist. DELETE needs the matching nested item's ID.
      const item = productItems(r).find(item => item.sellableId === id);
      if (!item) throw new Error('Saved product missing from Laravel wishlist');
      const m = map(scope);
      m[slug] = item.id;
      setMap(m);
      return r;
    });
  // DELETE /api/customers/saved-items/{id}
  const unsaveItem = (slug, scope = currentSavedScope()) =>
    writeSaved(slug, scope, async () => {
      const request = getLiveRequest();
      if (!request) return null;
      const m = map(scope);
      const sid = m[slug];
      if (sid == null) return null;
      await request('DELETE', SAVED_ITEMS + '/' + sid);
      if (!scope.owns()) return null;
      const latest = map(scope);
      delete latest[slug];
      setMap(latest);
      return true;
    });
  // GET /api/customers/wishlists -> default list's items -> product slugs
  const loadSaved = async (scope = currentSavedScope()) => {
    const request = getLiveRequest();
    if (!request || !scope.owns()) return null;
    map(scope);
    const seen = new Set();
    let path = WISHLISTS;
    let wishlist;
    while (!wishlist) {
      if (seen.has(path) || seen.size >= 50) throw new Error('Invalid Laravel wishlist pagination');
      seen.add(path);
      const r = await request('GET', path);
      if (!scope.owns()) return null;
      const lists = r?.member ?? r?.['hydra:member'];
      if (!Array.isArray(lists)) throw new Error('Invalid Laravel wishlist collection');
      wishlist = lists.find(list => list?.isDefault === true);
      const view = r.view ?? r['hydra:view'];
      const next = view?.next ?? view?.['hydra:next'];
      if (wishlist || next == null) break;
      if (typeof next !== 'string' || !next) throw new Error('Invalid Laravel wishlist pagination');
      const url = new URL(next, 'https://wishlist.invalid' + path);
      if (url.pathname !== WISHLISTS) throw new Error('Invalid Laravel wishlist pagination');
      // Keep requests on the configured API even when Laravel emits absolute links.
      path = WISHLISTS + url.search;
    }
    if (!wishlist) return [];
    const m = map(scope);
    const byApi = new Map(VF_PRODUCTS.map(product => [product.apiId, product.id]));
    const slugs = [];
    // Items saved before products were known by code carry the old slug; read them as codes.
    productItems(wishlist).forEach(it => {
      const raw = byApi.get(it.sellableId) || it.metadata?.slug;
      const s = raw && (vfProductId(raw) || raw);
      if (s) {
        slugs.push(s);
        m[s] = it.id;
      }
    });
    setMap(m);
    return slugs;
  };
  return {saveItem, unsaveItem, loadSaved};
}
