import type {ComponentMessages} from '../../../../design-system/utils/messages.js';

// LineItem's built-in wording (accessible names and small labels), read with useMessages.
export const messages: Record<'en' | 'fa', ComponentMessages['LineItem']> = {
  en: {
    remove: 'Remove',
    unavailable: 'No longer available'
  },
  fa: {
    remove: 'حذف',
    unavailable: 'دیگر موجود نیست'
  }
};
