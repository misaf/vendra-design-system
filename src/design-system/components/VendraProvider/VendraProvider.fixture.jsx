import React from 'react';
import {Alert} from '../Alert/Alert.jsx';
import {FilterBar} from '../../../storefront/catalog/shop/components/FilterBar/FilterBar.tsx';
import {LanguageSwitch} from '../../../storefront/shell/components/LanguageSwitch/LanguageSwitch.tsx';
import {NavLink} from '../NavLink/NavLink.jsx';
import {VendraProvider} from './VendraProvider.jsx';

const regionalMessages = {
  pt: {Alert: {close: 'Fechar'}, FilterBar: {clearAll: 'Limpar filtros'}},
  'pt-br': {Alert: {close: 'Fechar aviso'}, FilterBar: {remove: 'Retirar {label}'}},
  'pt-PT': {Alert: {close: 'Fechar mensagem'}}
};

export function Fixture() {
  const [path, setPath] = React.useState('');
  const [events, setEvents] = React.useState([]);
  const [filters, setFilters] = React.useState(['occasion', 'stock']);
  const [language, setLanguage] = React.useState('en');
  return (
    <div>
      <VendraProvider navigate={setPath}>
        <NavLink href="/shop">Shop</NavLink>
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
      <output data-test="events">{JSON.stringify(events)}</output>
    </div>
  );
}
