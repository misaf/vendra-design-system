# Button

Pill-shaped action button; use primary for the one main action per view (Add to bag, Checkout).

```jsx
<Button iconEnd="arrow-right">Shop the collection</Button>
<Button variant="secondary" size="sm">Details</Button>
```

Variants: primary · secondary · soft · ghost. Sizes: sm 36 / md 46 / lg 56px. `block` for full-width.

`href` (+ `target`, `rel`) renders `<a>` for navigation ("Shop now", "View all"); without it, React Aria's Button for actions (it takes `onClick` and other pointer/mouse events, `type`, `disabled`, `id`, `data-*`, `aria-label`/`-labelledby`/`-describedby` and `aria-pressed`/`-expanded`/`-controls`/`-haspopup`/`-current`; other attributes such as `title` or `tabIndex` aren't passed on). Disabled links drop the href and get `aria-disabled`. With `href` it is React Aria's Link: wrap the app in React Aria's `RouterProvider` and in-site links navigate through your router (the storefront's `shell/Shell.jsx` does this); without one they load normally.

`loading` makes the button pending: it keeps focus (so a keyboard user isn't dropped) but can't be pressed, and `loadingLabel` is announced through an inline text status. The wrapper blocks activation and implicit submit while pending without creating live announcements that reference a button which completion may unmount. Pending callbacks are suppressed while focus/hover callbacks remain available. Pending styles use the existing loading class. Implicit submission is guarded while pending; another enabled submit button remains usable. Explicit `disabled` still uses native disabled semantics. Action buttons block pointer starts while loading or disabled so a delayed press fallback cannot replay that gesture after the button becomes enabled.

For links, `onClick` receives the native React click event once for pointer or keyboard activation. Calling `event.preventDefault()` cancels navigation for either input method. Link callbacks are suppressed while disabled or pending; callbacks that allow navigation preserve the ordinary link/router behavior.

## Usage

**Use when:** One `primary` per view for the main action; `secondary`/`soft`/`ghost` for the rest. `loading` while a request runs (keep the label; add `loadingLabel`). `disabled` only when the reason is visible nearby.

**Don’t use when:** Don’t use for navigation-heavy lists (NavLink, MenuList) or icon-only actions (IconButton). Don’t disable a submit button to hide validation — show the errors instead.

- Caller `className` may supply ordinary `tw:` utilities to override variant defaults. The underlying React Aria interaction state is independent of styling.
