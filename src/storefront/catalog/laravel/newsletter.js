// POST /api/marketing/newsletter-subscriptions {email, name} -> 204
/**
 * @param {ReturnType<typeof import('../../../platform/browser/integrations/request.js').createRequest>} request
 * @param {string} email
 * @param {string} [name]
 */
export async function subscribeToNewsletter(request, email, name) {
  return request('POST', '/api/marketing/newsletter-subscriptions', {email, name: name || null});
}
