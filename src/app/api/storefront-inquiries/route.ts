import {loadLocaleSettings} from '../../../platform/locale/server-settings';
import {storefrontApiBase} from '../../../platform/server/catalog-mode';
import {createStorefrontLaravelHttp} from '../../../platform/server/laravel-http';
import {VendraApiError, isRecord} from '../../../platform/server/laravel/errors.mjs';
import {submitInquiry} from '../../../storefront/content/laravel/inquiries.js';
import {VF_STORE, vfLanguage} from '../../../storefront/store/store-config.js';

export async function POST(request: Request) {
  const apiBase = await storefrontApiBase();
  if (!apiBase) return new Response(null, {status: 404});
  if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json')
    return new Response(null, {status: 415});
  const idempotencyKey = request.headers.get('Idempotency-Key');
  if (!idempotencyKey || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(idempotencyKey))
    return new Response(null, {status: 422});

  const body: unknown = await request.json().catch(() => null);
  if (!isRecord(body)) return new Response(null, {status: 422});
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  if (
    !name ||
    name.length > 255 ||
    !email ||
    email.length > 255 ||
    !message ||
    message.length > 5000 ||
    phone.length > 64
  )
    return new Response(null, {status: 422});

  const settings = await loadLocaleSettings(VF_STORE.tenant);
  const lang = vfLanguage(request.headers.get('Accept-Language') ?? '', settings);
  try {
    const api = createStorefrontLaravelHttp({apiBase, lang});
    await submitInquiry(
      (_operation, path, payload) =>
        api.request(
          path,
          {
            method: 'POST',
            headers: {'Idempotency-Key': idempotencyKey},
            body: JSON.stringify(payload)
          },
          204
        ),
      {name, email, message, phone: phone || null, preferredLocale: lang}
    );
    return new Response(null, {status: 204});
  } catch (error) {
    const status = error instanceof VendraApiError ? error.status : null;
    return new Response(null, {status: status === 422 || status === 429 ? status : 502});
  }
}
