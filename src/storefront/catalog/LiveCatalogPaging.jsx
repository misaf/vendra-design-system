import React from 'react';
import {Button} from '../../design-system/components/Button/Button.jsx';
import {vfRouteUrl} from '../shell/routing.js';
import {VF_STORE} from '../store/store-config.js';
import {liveCatalogCopy} from './live-copy.js';

export function LiveCatalogPaging({route, page, total, settings}) {
  const last = Math.max(1, Math.ceil(total / VF_STORE.shopPageSize));
  const previous = page > 1 ? Math.min(last, page - 1) : null;
  const next = page < last ? page + 1 : null;
  if (!previous && !next) return null;
  const copy = liveCatalogCopy(route.lang, settings);
  return (
    <nav aria-label={copy.pages} className="tw:flex tw:flex-wrap tw:justify-center tw:gap-3">
      {previous && (
        <Button variant="secondary" href={vfRouteUrl({...route, page: previous})}>
          {copy.previousPage}
        </Button>
      )}
      {next && (
        <Button variant="secondary" href={vfRouteUrl({...route, page: next})}>
          {copy.nextPage}
        </Button>
      )}
    </nav>
  );
}
