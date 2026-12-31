import React from 'react';
import {NavLink} from './NavLink.tsx';

export function Fixture() {
  const [opened, setOpened] = React.useState('');
  const [presses, setPresses] = React.useState(0);
  return (
    <nav aria-label="Site">
      <NavLink href="#shop" current>
        Shop
      </NavLink>
      <NavLink href="#journal">Journal</NavLink>
      <NavLink variant="menu" onClick={() => setOpened('weddings')}>
        Weddings
      </NavLink>
      <NavLink
        variant="footer"
        href="#account"
        current
        className="account-link tw:text-lg"
        style={{marginTop: 16}}
        data-test="footer-link"
      >
        Account
      </NavLink>
      <NavLink variant="footer" href="#help">
        Help
      </NavLink>
      <NavLink variant="menu" current href="#orders">
        Orders
      </NavLink>
      <NavLink
        href=""
        ref={element => {
          if (element) element.dataset.refTag = element.tagName;
        }}
        onClick={() => setPresses(count => count + 1)}
      >
        Empty href
      </NavLink>
      <output data-test="presses">{presses}</output>
      <output data-test="opened">{opened}</output>
    </nav>
  );
}
