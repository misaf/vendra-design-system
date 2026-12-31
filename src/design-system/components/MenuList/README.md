# MenuList

Vertical <nav> of NavLinks with an optional eyebrow — mobile menu (variant="menu") or footer columns (variant="footer").

```jsx
<MenuList title="Shop">
  <NavLink variant="footer">Bouquets</NavLink>
  <NavLink variant="footer">Boxes</NavLink>
</MenuList>
```

## Usage

**Use when:** Vertical lists of links: account menu, mobile drawer, footer columns.

**Don’t use when:** Don’t use for actions with side effects (Button) or tabbed content (Tabs).


MenuList is typed through `MenuListProps`. A string title names the navigation landmark
unless an explicit `label` is supplied. For a rich title, supply a label. The
`ag-menu--inverse` class retains the inverse text and selected-link treatment.
