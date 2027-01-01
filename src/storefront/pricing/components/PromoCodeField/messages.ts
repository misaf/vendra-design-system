import type {ComponentMessages} from '../../../../design-system/utils/messages.js';

// PromoCodeField's built-in wording (accessible names and small labels), read with useMessages.
export const messages: Record<'en' | 'fa', ComponentMessages['PromoCodeField']> = {
  en: {label: 'Promo code', apply: 'Apply', remove: 'Remove code', reveal: 'Have a promo code?'},
  fa: {label: 'کد تخفیف', apply: 'اعمال', remove: 'حذف کد', reveal: 'کد تخفیف دارید؟'}
};
