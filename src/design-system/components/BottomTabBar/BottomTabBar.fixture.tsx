import React from 'react';
import {BottomTabBar} from './BottomTabBar.tsx';

export function Fixture() {
  const [opened, setOpened] = React.useState('');
  return (
    <div>
      <BottomTabBar
        label="Main"
        items={[
          {id: 'home', icon: 'house', label: 'Home', href: '#home', current: true},
          {id: 'shop', icon: 'flower-2', label: 'Shop', href: '#shop'},
          {id: 'menu', icon: 'menu', label: 'Menu', onClick: () => setOpened('menu')},
          {id: 'bag', icon: 'shopping-bag', label: 'Bag', href: '#bag', count: 2}
        ]}
      />
      <BottomTabBar
        aria-label="External"
        items={[
          {id: 'zero', icon: 'house', label: 'Zero', count: 0, href: '#zero', target: '_blank'},
          {
            id: 'localized',
            icon: 'shopping-bag',
            label: 'Localized',
            count: '۰',
            href: '#localized',
            target: '_blank',
            rel: 'nofollow'
          },
          {
            id: 'action',
            icon: 'menu',
            label: 'Action',
            current: true,
            onClick: () => setOpened('action')
          }
        ]}
      />
      <output data-test="opened">{opened}</output>
    </div>
  );
}
