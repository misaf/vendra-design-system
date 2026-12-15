import {VF_EMPTY_PAYMENT_DRAFT} from '../customer/customer-draft.js';
import {
  vfAddBagLine,
  vfAddCard,
  vfLineItems,
  vfLineToken,
  vfMergePriceChanges,
  vfReorderBag,
  vfRepriceLines,
  vfRestoreBagLine,
  vfSetBagLineQuantity,
  vfUndoCardAddition
} from './cart-lines.js';

// A retained control can submit after the shopper switches accounts. Bind it to the cart owner
// that rendered it, and reject it once another owner's actions have taken over.
export function createCartActionOwner({getSnapshot, update, sampleLines, track}) {
  let active;
  return customerId => {
    if (active?.customerId === customerId) return active.actions;
    const owner = {customerId, actions: null};
    const owns = snapshot => active === owner && snapshot.customerId === customerId;
    owner.actions = createCartActions({
      getSnapshot,
      update: change =>
        update(current => {
          if (!owns(current)) return null;
          return typeof change === 'function' ? change(current) : change;
        }),
      owns,
      sampleLines,
      track
    });
    active = owner;
    return owner.actions;
  };
}

// Cart actions share the session's atomic update so bag edits can invalidate checkout state.
function createCartActions({getSnapshot, update, owns, sampleLines, track}) {
  return {
    // Prices the bag from the current catalog and returns what changed, so a step can stop and
    // show the new prices before the customer continues.
    reprice: () => {
      const current = getSnapshot();
      if (!owns(current)) return [];
      const {lines, changes} = vfRepriceLines(current.bag);
      if (changes.length)
        update(current => ({
          order: null,
          bag: lines,
          priceChanges: vfMergePriceChanges(current.priceChanges, changes, lines)
        }));
      return changes;
    },
    // The customer has seen the new prices and continued.
    seenPrices: () =>
      update(current => (Object.keys(current.priceChanges).length ? {priceChanges: {}} : null)),
    reorder: (order, mode = 'replace') =>
      update(current => {
        const bag = vfReorderBag(order.lines, current.bag, mode);
        return {
          order: null,
          paymentDraft: {...VF_EMPTY_PAYMENT_DRAFT},
          cardAddition: null,
          bag,
          delivery:
            mode === 'add' && current.bag.length
              ? current.delivery
              : {
                  ...order.delivery,
                  date: '',
                  slot: null
                }
        };
      }),
    // listName names the list the line was added from (e.g. 'saved') for analytics.
    add: (line, date, listName) =>
      update(p => {
        track?.event('add_to_cart', {
          items: [
            {
              // Analytics and the studio's reports know a product by its code.
              item_id: vfLineToken(line) || line.id,
              price: line.unit,
              quantity: line.qty,
              ...(listName ? {item_list_name: listName} : {})
            }
          ]
        });
        return {
          order: null,
          ...(date && date !== p.delivery.date
            ? {delivery: {...p.delivery, date, slot: null}}
            : {}),
          bag: vfAddBagLine(p.bag, line)
        };
      }),
    setQty: (id, q) =>
      update(p => ({
        order: null,
        bag: vfSetBagLineQuantity(p.bag, id, q)
      })),
    // The message for a line's handwritten card.
    setCard: (id, card) =>
      update(p => ({
        order: null,
        bag: p.bag.map(x =>
          x.id === id
            ? {
                ...x,
                card
              }
            : x
        )
      })),
    addCard: id =>
      update(current => {
        const added = vfAddCard(current.bag, id);
        return added ? {order: null, bag: added.lines, cardAddition: added.cardAddition} : null;
      }),
    undoCard: () =>
      update(current => ({
        order: null,
        bag: vfUndoCardAddition(current.bag, current.cardAddition),
        cardAddition: null
      })),
    remove: id =>
      update(p => {
        const line = p.bag.find(x => x.id === id);
        if (line)
          track?.event('remove_from_cart', {
            items: vfLineItems([line]),
            value: line.unit * line.qty
          });
        return {
          order: null,
          bag: p.bag.filter(x => x.id !== id)
        };
      }),
    // Undo restores the captured configuration and its original position, without repricing it.
    restoreLine: (line, index) =>
      update(p => {
        const bag = vfRestoreBagLine(p.bag, line, index);
        if (bag === p.bag) return null;
        track?.event('add_to_cart', {
          items: vfLineItems([line]),
          value: line.unit * line.qty
        });
        return {
          order: null,
          bag
        };
      }),
    reset: () =>
      update({
        order: null,
        paymentDraft: {...VF_EMPTY_PAYMENT_DRAFT},
        cardAddition: null,
        bag: sampleLines,
        priceChanges: {}
      })
  };
}
