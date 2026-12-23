import {legacyCatalogRedirect} from '../../../_routing/legacy-catalog';

export async function GET(
  request: Request,
  {params}: {params: Promise<{locale: string; slug: string}>}
) {
  return legacyCatalogRedirect(request, await params);
}
