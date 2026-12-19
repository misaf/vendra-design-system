export async function sendLiveInquiry(payload, lang) {
  const base = process.env.NEXT_PUBLIC_VF_BASE_PATH || '';
  const response = await fetch(base + '/api/storefront-inquiries/', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', 'Accept-Language': lang},
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(25_000)
  });
  return response.status;
}
