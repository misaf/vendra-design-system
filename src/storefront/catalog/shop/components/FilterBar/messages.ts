import type {ComponentMessages} from '../../../../../design-system/utils/messages.js';

// FilterBar's built-in wording (accessible names and small labels), read with useMessages.
export const messages = {
  en: {
    label: 'Active filters',
    remove: 'Remove {label}',
    clearAll: 'Clear all'
  },
  fa: {
    label: 'فیلترهای فعال',
    remove: 'حذف {label}',
    clearAll: 'پاک کردن همه'
  }
} satisfies {en: ComponentMessages['FilterBar']; fa: ComponentMessages['FilterBar']};
