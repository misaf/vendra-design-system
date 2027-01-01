import type {ComponentMessages} from '../../utils/messages.js';

// AnnouncementBar's built-in wording (accessible names and small labels), read with useMessages.
export const messages = {
  en: {
    close: 'Dismiss'
  },
  fa: {
    close: 'بستن'
  }
} satisfies {en: ComponentMessages['AnnouncementBar']; fa: ComponentMessages['AnnouncementBar']};
