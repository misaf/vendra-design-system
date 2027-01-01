import type {ComponentMessages} from '../../../../design-system/utils/messages.js';

// ProductCard's built-in wording (accessible names and small labels), read with useMessages.
export const messages: Record<'en' | 'fa', ComponentMessages['ProductCard']> = {
  en: {
    placeholder: 'Bouquet photo',
    favorite: 'Save'
  },
  fa: {
    placeholder: 'عکس دسته‌گل',
    favorite: 'ذخیره'
  }
};
