import React from 'react';
import {NavLink} from '../NavLink/NavLink.jsx';
import {MenuList} from './MenuList.tsx';

export function Fixture() {
  return (
    <div>
      <MenuList title="Explore">
        <NavLink variant="menu" href="#weddings">
          Weddings
        </NavLink>
        {null}
        {false}
        <NavLink variant="menu" href="#journal">
          Journal
        </NavLink>
      </MenuList>
      <MenuList title={<em>Help</em>} label="Help pages">
        <NavLink variant="menu" href="#faq">
          FAQ
        </NavLink>
      </MenuList>
      <MenuList
        title="Account"
        label="Account pages"
        className="account-menu"
        style={{marginTop: 16}}
        data-test="account-menu"
      >
        <NavLink variant="footer" href="#orders" current>
          Orders
        </NavLink>
        <NavLink variant="footer" href="#profile">
          Profile
        </NavLink>
      </MenuList>
    </div>
  );
}
