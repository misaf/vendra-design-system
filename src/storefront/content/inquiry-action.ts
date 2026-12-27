import type {InquiryAction, InquiryInput, InquiryResult} from './content-contract.ts';

// The demo's existing injected fixture can exercise the same error and retry contract.
export type InquiryFixture = {
  inquiry(input: InquiryInput & {occasion: string; preferredLocale: string}): Promise<unknown>;
  preferredLocale(): string;
  live: boolean;
};

export function sampleInquiry(
  getApi: () => InquiryFixture | null,
  occasion: string
): InquiryAction {
  return {
    required: {name: occasion === 'weddings', email: false, phoneOrEmail: true},
    async submit(input) {
      const api = getApi();
      if (!api) return {kind: 'unavailable'};
      if (!api.live) return {kind: 'preview'};
      try {
        await api.inquiry({...input, occasion, preferredLocale: api.preferredLocale()});
        return {kind: 'accepted'};
      } catch (error) {
        return {kind: 'rejected', error};
      }
    }
  };
}

export function publicInquiry(send: (input: InquiryInput) => Promise<number>): InquiryAction {
  return {
    required: {name: true, email: true, phoneOrEmail: false},
    async submit(input): Promise<InquiryResult> {
      try {
        const status = await send(input);
        if (status === 204) return {kind: 'accepted'};
        return {
          kind: 'rejected',
          error: {kind: status === 422 ? 'validation' : 'server'},
          limited: status === 429
        };
      } catch (error) {
        return {kind: 'rejected', error};
      }
    }
  };
}
