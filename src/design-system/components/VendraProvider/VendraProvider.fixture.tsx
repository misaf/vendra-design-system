import React from 'react';
import {Alert} from '../Alert/Alert.tsx';
import {FilterBar} from '../../../storefront/catalog/shop/components/FilterBar/FilterBar.tsx';
import {LanguageSwitch} from '../../../storefront/shell/components/LanguageSwitch/LanguageSwitch.tsx';
import {NavLink} from '../NavLink/NavLink.tsx';
import {VendraProvider} from './VendraProvider.tsx';
import {useDensity} from '../../utils/density.js';
import {useLocales} from '../../utils/locale.js';
import {LOCALES} from '../../utils/locales.js';
import type {AnalyticsEvent} from '../../utils/analytics.js';

function ContextProbe() {
  const density = useDensity();
  const locales = useLocales();
  return (
    <output data-test="context">
      {JSON.stringify({density, languages: Object.keys(locales)})}
    </output>
  );
}

const regionalMessages = {
  pt: {Alert: {close: 'Fechar'}, FilterBar: {clearAll: 'Limpar filtros'}},
  'pt-br': {Alert: {close: 'Fechar aviso'}, FilterBar: {remove: 'Retirar {label}'}},
  'pt-PT': {Alert: {close: 'Fechar mensagem'}}
};

export function Fixture() {
  const [path, setPath] = React.useState('');
  const [events, setEvents] = React.useState<AnalyticsEvent[]>([]);
  const [filters, setFilters] = React.useState(['occasion', 'stock']);
  const [language, setLanguage] = React.useState('en');
  return (
    <div>
      <VendraProvider navigate={setPath} useHref={href => '/base' + href}>
        <VendraProvider>
          <NavLink href="/shop">Shop</NavLink>
        </VendraProvider>
      </VendraProvider>
      <output data-test="path">{path}</output>
      <VendraProvider locale="fa-IR" messages={{fa: {Alert: {close: 'بستن پیام'}}}}>
        <Alert onClose={() => {}}>پیام</Alert>
      </VendraProvider>
      {['pt-BR', 'pt-PT', 'pt-AO', 'it-IT'].map(locale => (
        <VendraProvider key={locale} locale={locale} messages={regionalMessages}>
          <Alert onClose={() => {}}>{locale}</Alert>
        </VendraProvider>
      ))}
      <VendraProvider locale="pt-BR" messages={regionalMessages}>
        <Alert onClose={() => {}} closeLabel="Dispensar">
          Aviso
        </Alert>
        <FilterBar
          lang="pt-BR"
          filters={[{id: 'stock', label: 'disponíveis', onRemove: () => {}}]}
          onClearAll={() => {}}
        />
      </VendraProvider>
      <VendraProvider onEvent={event => setEvents(list => [...list, event])}>
        <LanguageSwitch value={language} onChange={setLanguage} />
        <FilterBar
          filters={filters.map(id => ({
            id,
            label: id,
            onRemove: () => setFilters(list => list.filter(item => item !== id))
          }))}
          onClearAll={() => setFilters([])}
        />
      </VendraProvider>
      <VendraProvider
        density="tv"
        locales={{fa: LOCALES.fa}}
        locale="fa-IR"
        messages={{fa: {Alert: {close: 'بستن پیام داخلی'}}}}
      >
        <section data-test="inherited">
          <VendraProvider>
            <ContextProbe />
            <Alert onClose={() => {}}>Nested</Alert>
          </VendraProvider>
        </section>
        <section data-test="overridden">
          <VendraProvider density="compact" locale="en-US" locales={{en: LOCALES.en}}>
            <ContextProbe />
            <Alert onClose={() => {}}>Nested override</Alert>
          </VendraProvider>
        </section>
      </VendraProvider>
      <output data-test="events">{JSON.stringify(events)}</output>
    </div>
  );
}
