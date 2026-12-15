import {storefrontApiBase, liveJournalEnabled} from '../../../platform/server/catalog-mode';
import {createStorefrontLaravelHttp} from '../../../platform/server/laravel-http';
import {servePublicMedia} from '../../../platform/server/public-media';

export async function GET(request: Request) {
  const apiBase = await storefrontApiBase();
  const query = new URL(request.url).searchParams;
  if (!apiBase || (query.get('owner') === 'article' && !liveJournalEnabled())) {
    return new Response(null, {status: 404, headers: {'Cache-Control': 'no-store'}});
  }

  try {
    const http = createStorefrontLaravelHttp({apiBase});
    return await servePublicMedia(http, apiBase, query);
  } catch {
    return new Response(null, {status: 404, headers: {'Cache-Control': 'no-store'}});
  }
}
