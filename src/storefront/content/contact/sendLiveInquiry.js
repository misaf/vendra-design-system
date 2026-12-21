import {createIdempotentSubmission} from '../../../platform/browser/integrations/idempotency.js';

const base = process.env.NEXT_PUBLIC_VF_BASE_PATH || '';
const {submit} = createIdempotentSubmission(async (method, path, body, {idempotencyKey}) => {
  const {lang, payload} = body;
  const response = await fetch(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Accept-Language': lang,
      'Idempotency-Key': idempotencyKey
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(25_000)
  });
  if (response.status !== 204) throw response;
  return response.status;
});

export async function sendLiveInquiry(payload, lang) {
  try {
    return await submit('live-inquiry:' + base, base + '/api/storefront-inquiries/', {
      lang,
      payload
    });
  } catch (error) {
    if (error instanceof Response) return error.status;
    throw error;
  }
}
