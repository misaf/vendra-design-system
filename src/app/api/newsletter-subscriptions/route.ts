import {liveNewsletterHttp, storefrontApiBase} from '../../../platform/server/catalog-mode';
import {VendraApiError, isRecord} from '../../../platform/server/laravel/errors.mjs';
import {loadLocaleSettings} from '../../../platform/locale/server-settings';
import {subscribeToNewsletter} from '../../../storefront/catalog/laravel/newsletter.js';
import {VF_STORE, vfLanguage} from '../../../storefront/store/store-config.js';

export async function POST(request: Request) {
  const apiBase = await storefrontApiBase();
  const settings = await loadLocaleSettings(VF_STORE.tenant);
  const lang = vfLanguage(request.headers.get('Accept-Language') ?? '', settings);
  const api = liveNewsletterHttp(apiBase, lang);
  if (!api) return new Response(null, {status: 404});
  if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json')
    return new Response(null, {status: 415});

  const body: unknown = await request.json().catch(() => null);
  const email = isRecord(body) && typeof body.email === 'string' ? body.email.trim() : '';
  if (!email || email.length > 255) return new Response(null, {status: 422});

  try {
    await subscribeToNewsletter(
      (method, path, payload) => api.request(path, {method, body: JSON.stringify(payload)}, 204),
      email
    );
    return new Response(null, {status: 204});
  } catch (error) {
    const status = error instanceof VendraApiError ? error.status : null;
    return new Response(null, {status: status === 422 || status === 429 ? status : 502});
  }
}
