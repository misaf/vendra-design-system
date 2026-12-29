// Renders one component's fixture (components/<Name>/<Name>.fixture.jsx or .tsx, its `Fixture` export)
// inside VendraProvider, in the page language: ?component=FilterBar&lang=fa.
import React from 'react';
import {createRoot} from 'react-dom/client';
import {VendraProvider} from '../../src/design-system/components/VendraProvider/VendraProvider.jsx';

import fixtures from 'fixtures:design-system';
const query = new URLSearchParams(location.search);
const name = query.get('component');
const lang = query.get('lang') === 'fa' ? 'fa' : 'en';
document.documentElement.lang = lang;
document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
const matches = Object.entries(fixtures).filter(([file]) =>
  ['.fixture.jsx', '.fixture.tsx'].some(ext => file.endsWith('/' + name + '/' + name + ext))
);
if (matches.length > 1) throw new Error('Duplicate fixture for ' + name);
const load = matches[0]?.[1];
if (!load) throw new Error('No fixture for ' + name);
load().then(({Fixture}) =>
  createRoot(document.getElementById('root')).render(
    <VendraProvider locale={lang === 'fa' ? 'fa-IR' : 'en-US'}>
      <Fixture lang={lang} />
    </VendraProvider>
  )
);
