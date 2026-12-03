'use client';

import dynamic from 'next/dynamic';
import {LiveCatalogNotFound, useLiveCatalog} from './_live-catalog/LiveCatalogDocument';

const DemoNotFound = dynamic(() => import('./_document/DemoNotFound'));

export default function NotFound() {
  if (useLiveCatalog()) return <LiveCatalogNotFound />;
  return <DemoNotFound />;
}
