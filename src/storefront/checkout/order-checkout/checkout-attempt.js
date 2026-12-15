/** Create a request snapshot before submitting it. The caller supplies the attempt key. */
export function checkoutAttempt(record, request, key) {
  const snapshot = JSON.parse(JSON.stringify({record, request, key}));
  return Object.freeze({...snapshot, request: Object.freeze(snapshot.request)});
}
