import React from 'react';
import {Tabs, type TabItem} from './Tabs.tsx';

const ITEMS: TabItem[] = [
  {id: 'orders', label: 'Orders'},
  {id: 'addresses', label: 'Addresses'},
  {id: 'profile', label: 'Profile'}
];

export function Fixture() {
  const [tab, setTab] = React.useState('orders');
  const [pill, setPill] = React.useState('');
  return (
    <div>
      <Tabs items={ITEMS} value={tab} onChange={setTab} label="Account">
        {tab} panel
      </Tabs>
      <Tabs
        items={[
          {id: 'month', label: 'Month'},
          {id: 'year', label: 'Year'}
        ]}
        defaultValue="year"
        onChange={setPill}
        variant="pill"
        label="Calendar"
        className="fixture-list"
        listClassName="fixture-wrapper"
        panelClassName="fixture-panel"
      />
      <span data-test="pill-selection">{pill}</span>
      <Tabs
        items={[
          {id: 'first', label: 'First'},
          {id: 'second', label: 'Second'}
        ]}
        value="missing"
        label="Fallback"
      >
        Fallback content
      </Tabs>
    </div>
  );
}
