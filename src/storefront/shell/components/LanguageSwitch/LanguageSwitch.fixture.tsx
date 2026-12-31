import React from 'react';
import {VendraProvider} from '../../../../design-system/components/VendraProvider/VendraProvider.jsx';
import {LanguageSwitch} from './LanguageSwitch.tsx';

export function Fixture() {
  const [language, setLanguage] = React.useState('en');
  return (
    <div>
      <LanguageSwitch value={language} onChange={setLanguage} />
      <output data-test="language">{language}</output>
      <div data-density="tv">
        <LanguageSwitch
          value="fa"
          options={[{id: 'fa', label: 'فا'}]}
          label="Configured language"
        />
      </div>
      <VendraProvider
        messages={{
          en: {LanguageSwitch: {label: 'Preferred language'}},
          fa: {LanguageSwitch: {label: 'زبان دلخواه'}}
        }}
      >
        <LanguageSwitch
          value={language}
          options={[
            {id: 'en', label: 'English'},
            {id: 'fa', label: 'فارسی'}
          ]}
          onChange={setLanguage}
        />
      </VendraProvider>
    </div>
  );
}
