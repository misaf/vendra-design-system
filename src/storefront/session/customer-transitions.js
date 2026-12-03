import {mobile as vfMobile} from '../../design-system/utils/input.js';
import {vfProductIds} from '../catalog/catalog.js';
import {
  VF_EMPTY_PAYMENT_DRAFT,
  vfCustomerState,
  vfEmptyCustomer,
  vfGuestCustomers,
  vfRestoreCustomer
} from '../customer/customer-draft.js';
import {VF_DELIVERY} from '../delivery/delivery-draft.js';

export function vfSwitchSessionCustomer(current, customerId, continueCheckout) {
  const previous = vfCustomerState(current);
  let customers = {...current.customers, [current.customerId]: previous};
  const signedOut =
    customerId === 'guest' ? Object.keys(customers).filter(id => id !== 'guest') : [];
  if (customerId === 'guest') customers = vfGuestCustomers(customers);

  let next = vfRestoreCustomer(customers[customerId]);
  if (current.customerId === 'guest' && customerId !== 'guest') {
    const claimed = previous.orders.filter(
      order => vfMobile(order.delivery?.senderPhone) === customerId
    );
    const claimedIds = new Set(claimed.map(order => order.id));
    next = {
      ...next,
      orders: [...claimed, ...next.orders].filter(
        (order, index, all) => all.findIndex(item => item.id === order.id) === index
      ),
      lastOrder: claimed[0] || next.lastOrder
    };
    customers.guest = {
      ...previous,
      orders: previous.orders.filter(order => !claimedIds.has(order.id)),
      order: claimedIds.has(previous.order?.id) ? null : previous.order,
      lastOrder: claimedIds.has(previous.lastOrder?.id) ? null : previous.lastOrder
    };
    if (continueCheckout) {
      next = {
        ...next,
        delivery: previous.delivery,
        paymentDraft: previous.paymentDraft,
        order: null
      };
      customers.guest = {
        ...customers.guest,
        delivery: {...VF_DELIVERY},
        paymentDraft: vfEmptyCustomer().paymentDraft
      };
    }
  }

  return {
    signedOut,
    patch: {
      ...next,
      saved: Array.isArray(next.saved) ? vfProductIds(next.saved) : [],
      integrationError: false,
      customerId,
      customers,
      cardAddition: null,
      checkoutNotice: null,
      checkoutErrors: null,
      announcement: ''
    }
  };
}

export const vfCheckoutSnapshot = ({bag, delivery}) => JSON.stringify({bag, delivery});

export function vfCompleteSessionOrder(current, order, signedOut) {
  const ownerId = order.customerId;
  if (ownerId && ownerId !== current.customerId) {
    // After sign-out nothing of that customer stays here, even once someone else signs
    // in; the order is the server's.
    if (current.customerId === 'guest' || signedOut.has(ownerId)) return null;
    const owner = current.customers[ownerId] || vfEmptyCustomer();
    if (owner.orders.some(previous => previous.id === order.id)) return null;
    return {
      customers: {
        ...current.customers,
        [ownerId]: {
          ...owner,
          order: null,
          lastOrder: order,
          orders: [order, ...owner.orders]
        }
      }
    };
  }
  // A late response belongs to the submitted checkout, not a bag edited since then.
  if (current.orders.some(previous => previous.id === order.id)) return null;
  const unchanged =
    !order.checkoutSnapshot || order.checkoutSnapshot === vfCheckoutSnapshot(current);
  return {
    lastOrder: order,
    orders: [order, ...current.orders],
    ...(unchanged
      ? {
          order,
          checkoutNotice: null,
          bag: [],
          priceChanges: {},
          paymentDraft: {...VF_EMPTY_PAYMENT_DRAFT},
          cardAddition: null,
          delivery: {...VF_DELIVERY}
        }
      : {
          order: null,
          checkoutNotice: order
        })
  };
}
