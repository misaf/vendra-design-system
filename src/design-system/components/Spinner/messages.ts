import type {ComponentMessages} from '../../utils/messages.js';

// Spinner's built-in wording (accessible names and small labels), read with useMessages.
export const messages = {
  en: {
    label: 'Loading'
  },
  fa: {
    label: 'در حال بارگذاری'
  }
} satisfies {en: ComponentMessages['Spinner']; fa: ComponentMessages['Spinner']};
