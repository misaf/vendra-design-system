import type {ComponentMessages} from '../../../../design-system/utils/messages.js';

// TrustSeal's built-in wording (accessible names and small labels), read with useMessages.
export const messages = {
  en: {
    enamad: 'eNamad trust seal',
    samandehi: 'Samandehi registration'
  },
  fa: {
    enamad: 'نماد اعتماد الکترونیکی',
    samandehi: 'نشان ساماندهی'
  }
} satisfies {en: ComponentMessages['TrustSeal']; fa: ComponentMessages['TrustSeal']};
