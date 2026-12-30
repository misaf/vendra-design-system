import type {ComponentMessages} from '../../../../../design-system/utils/messages.js';

// ResendCode's built-in wording (accessible names and small labels), read with useMessages.
export const messages = {
  en: {
    wait: 'You can ask for a new code in {time}.',
    ready: 'You can ask for a new code now.',
    resend: 'Send a new code'
  },
  fa: {
    wait: 'تا {time} دیگر می‌توانید کد تازه بخواهید.',
    ready: 'اکنون می‌توانید کد تازه بخواهید.',
    resend: 'ارسال کد تازه'
  }
} satisfies {en: ComponentMessages['ResendCode']; fa: ComponentMessages['ResendCode']};
