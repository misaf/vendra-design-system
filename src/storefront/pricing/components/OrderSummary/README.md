# OrderSummary

Read-only order lines + totals (order page, confirmation). For editable bag lines use LineItem. Every amount (line totals and sum rows) renders as a `Price`, so totals have the same tabular digits as product prices and stay in one piece in Persian.

```jsx
<OrderSummary
  title="Your order"
  lines={[
    {
      name: 'VF-8RD5WN',
      href: '?view=product&id=lavender-whisper',
      image: src,
      meta: 'Generous · × 1',
      note: '“Happy birthday, Mum”',
      total: '4,100,000 Toman'
    }
  ]}
  sums={[
    {label: 'Subtotal', value: '4,100,000 Toman'},
    {label: 'Delivery', value: '250,000 Toman'},
    {label: 'Total', value: '4,350,000 Toman', strong: true}
  ]}
/>
```

- The name is the product code, set in `--font-code`; it is an `<a href>` only when `href` is given (navigation is always a link).
- All values arrive pre-formatted through `money()`; the note is italic in EN and upright in FA.
- Pass a localized `itemsDisclosureLabel` to collapse the line items by default while keeping totals visible.

## Usage

**Use when:** Totals block in Bag, Checkout and the order page.

**Don’t use when:** Don’t use as a receipt substitute for payment details (PaymentCard).

Ownership: storefront `pricing/components`. The component uses native TypeScript and semantic component utilities.
