# Card

Generic surface for summaries, notes, and grouped content.

```jsx
<Card variant="sunken">
  <h3>Order summary</h3>…
</Card>
```

## Usage

**Use when:** Plain grouped surface for settings, forms and panels.

**Don’t use when:** Don’t nest Cards, or wrap components that already have a surface (AddressCard, PaymentCard, Alert).

The native TypeScript `CardProps` contract supports numeric or CSS-length padding,
`div` refs, DOM/ARIA attributes and consumer class/style overrides. Default surface classes
are shared with AddressCard. Native CSS retains print pagination.
