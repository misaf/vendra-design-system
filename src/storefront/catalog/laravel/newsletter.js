// POST /api/marketing/newsletter-subscriptions {email, name} -> 204
/**
 * @param {(method: string, path: string, body: {email: string, name: string | null}) => Promise<unknown>} request
 * @param {string} email
 * @param {string} [name]
 */
export async function subscribeToNewsletter(request, email, name) {
  return request('POST', '/api/marketing/newsletter-subscriptions', {email, name: name || null});
}
