// POST /api/support/inquiries {name,email,message,phone,occasion,preferredLocale} -> 204 (throttled)
/**
 * @param {ReturnType<typeof import('../../../platform/browser/integrations/idempotency.js').createIdempotentSubmission>['submit']} submit
 * @param {any} body
 */
export async function submitInquiry(submit, body) {
  return submit('inquiry', '/api/support/inquiries', body);
}
