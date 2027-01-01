import type {ComponentMessages} from '../../../../../design-system/utils/messages.js';

// AddressCard's built-in wording (accessible names and small labels), read with useMessages.
export const messages: Record<'en' | 'fa', ComponentMessages['AddressCard']> = {
  en: {
    edit: 'Edit {name}',
    delete: 'Delete {name}',
    default: 'Default',
    makeDefault: 'Set as default'
  },
  fa: {
    edit: 'ویرایش {name}',
    delete: 'حذف {name}',
    default: 'پیش‌فرض',
    makeDefault: 'پیش‌فرض کن'
  }
};
