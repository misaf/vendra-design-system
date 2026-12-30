// Shared surface defaults also serve AddressCard; the native print hook is retained.
export const cardBase =
  'ag-card tw:component:border-hair tw:component:border-solid tw:component:rounded-md';

// Static typed variants keep Card within the measured small-component budget.
export const cardVariants = {
  default: 'tw:component:bg-card tw:component:border-subtle',
  sunken: 'tw:component:bg-sunken tw:component:border-transparent',
  raised:
    'tw:component:bg-card tw:component:border-transparent tw:component:[box-shadow:var(--shadow-md)]'
};
