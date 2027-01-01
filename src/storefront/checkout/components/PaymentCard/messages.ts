import type {ComponentMessages} from '../../../../design-system/utils/messages.js';

// PaymentCard's built-in wording (accessible names and small labels), read with useMessages.
export const messages: Record<'en' | 'fa', ComponentMessages['PaymentCard']> = {
  en: {
    card: 'Card number',
    holder: 'Card holder',
    bank: 'Bank',
    amount: 'Amount',
    copy: 'Copy',
    copied: 'Copied'
  },
  fa: {
    card: 'شماره کارت',
    holder: 'به نام',
    bank: 'بانک',
    amount: 'مبلغ',
    copy: 'کپی',
    copied: 'کپی شد'
  }
};
