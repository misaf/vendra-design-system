import React from 'react';
import {useSavedItems} from '../useSavedItems.js';
import {VF_NAV} from '../../../platform/browser/page-focus.js';
import {vfCopy} from './copy.js';
import {VF_PRODUCTS, vfProductBadge, vfProductImage, vfProductSub} from '../../catalog/catalog.js';
import {vfBagLine, vfLineDetail} from '../../cart/cart-lines.js';
import {vfTokenText} from '../../catalog/catalog.js';
import {vfLineQuantityMax} from '../../cart/cart-lines.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {vfPageRoute} from '../../shell/routing.js';

const PREVIEW_SAVED = ['VF-8RD5WN', 'VF-4CJ6ZB', 'VF-9FA2KE'];

export function useSaved(props) {
  const vfAnnouncement = useStorefrontPage(props, 'saved');
  const [removal, setRemoval] = React.useState(
    /** @type {{id?: string, restoredIndex?: number} | null} */ (null)
  );
  // Consume the currently displayed Undo once, even if a second click arrives before the commit.
  const latestRemoval = React.useRef(null);
  const [addedItem, setAddedItem] = React.useState(
    /** @type {{
      customerId: string | null,
      id: string,
      previousQty: number,
      line: {image: ReturnType<typeof vfProductImage>, name: string, meta: string, total: string}
    } | null} */ (null)
  );
  React.useEffect(() => {
    if (removal?.id) document.getElementById('vf-saved-undo')?.focus();
    else if (removal?.restoredIndex != null)
      VF_NAV.focusAfterRemoval('.ag-product__fav', removal.restoredIndex);
  }, [removal]);

  const savedItems = useSavedItems(props.store, PREVIEW_SAVED);
  const S = vfShellNavigation(props, 'saved');
  const L = S.lang;
  const st = props.store;
  const cart = st?.cart;
  const ids = savedItems.ids;
  const bag = cart?.lines || [];
  // Keep the confirmation and its Undo scoped to the customer who added the item.
  const added = addedItem?.customerId === (st?.customerId ?? null) ? addedItem : null;
  const C = vfCopy(S);
  const items = VF_PRODUCTS.filter(p => ids.includes(p.id));
  // A card's bag action: sold-out designs can't be added, designs with sizes choose one on the
  // product page (bag rows never edit sizes or extras), and the rest add one straight away.
  /** @returns {import('../customer-contract.ts').SavedCardAction} */
  const bagAction = product => {
    const name = vfTokenText(product.id);
    if (product.inStock === false) return {kind: 'unavailable', label: C.soldOut};
    if (product.sizes)
      return {
        kind: 'size',
        label: C.chooseSize,
        ariaLabel: C.chooseSizeLabel.replace('{name}', name),
        href: S.productLink(product.id).href
      };
    const line = vfBagLine(product);
    const previousQty = bag.find(item => item.id === line.id)?.qty || 0;
    if (vfLineQuantityMax(line, bag) - previousQty <= 0)
      return {kind: 'unavailable', label: C.inBag};
    return {
      kind: 'add',
      label: C.add,
      ariaLabel: C.addLabel.replace('{name}', name),
      onAdd: () => {
        const meta = vfLineDetail(product, null, [], L, S.localeSettings) + ' · × ' + S.n(1);
        cart?.add(line, vfPageRoute(props).date, 'saved');
        setAddedItem({
          customerId: st?.customerId ?? null,
          id: line.id,
          previousQty,
          line: {
            image: vfProductImage(product, L),
            name: product.id,
            meta,
            total: S.m(line.unit)
          }
        });
      }
    };
  };
  /** @type {import('../customer-contract.ts').SavedPageModel} */
  const saved = {
    state: 'ready',
    pending: false,
    items: items.map(p => ({
      ...S.productLink(p.id),
      id: p.id,
      images: [vfProductImage(p, L)],
      name: p.id,
      sub: vfProductSub(p, L),
      badge: vfProductBadge(p, L),
      price: S.m(p.price),
      stock: p.stock,
      action: bagAction(p),
      remove: () => {
        const current = savedItems.readIds();
        if (!current.includes(p.id)) return;
        const nextRemoval = {id: p.id};
        latestRemoval.current = nextRemoval;
        setRemoval(nextRemoval);
        savedItems.toggle(p.id);
      }
    }))
  };
  return {
    ...S,
    vfAnnouncement,
    t: {
      ...S.t,
      ...C
    },
    saved,
    countLabel: C.designCount(items.length),
    removedMessage: removal?.id ? C.removed.replace('{name}', vfTokenText(removal.id)) : '',
    undoRemove: () => {
      const id = removal?.id;
      if (!id || latestRemoval.current !== removal) return;
      latestRemoval.current = null;
      const current = savedItems.readIds();
      const restored = current.includes(id) ? current : [...current, id];
      // Add only the removed code, preserving other saved changes made since removal.
      if (!current.includes(id)) savedItems.toggle(id);
      const restoredIndex = VF_PRODUCTS.filter(product => restored.includes(product.id)).findIndex(
        product => product.id === id
      );
      setRemoval({restoredIndex});
    },
    addedOpen: !!added,
    addedLines: added ? [added.line] : [],
    addedSums:
      added && cart?.lines
        ? [
            {
              label: C.bagSubtotal.replace(
                '{count}',
                S.n(cart.lines.reduce((count, line) => count + line.qty, 0))
              ),
              value: S.m(cart.lines.reduce((sum, line) => sum + line.unit * line.qty, 0)),
              strong: true
            }
          ]
        : [],
    closeAdded: () => setAddedItem(null),
    // Undo returns the bag line to what it was before this card added to it.
    undoAdd: () => {
      if (!added) return;
      if (cart) {
        if (added.previousQty) cart.setQty(added.id, added.previousQty);
        else cart.remove(added.id);
      }
      setAddedItem(null);
    }
  };
}
