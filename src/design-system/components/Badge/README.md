# Badge

Small uppercase status label on product media or rows ("New", "Seasonal", "Sold out").

```jsx
<Badge tone="success">Seasonal</Badge>
```

Status tones neutral, info, success, warning and danger are shared with Alert and Toast; accent (peony) and solid (ink) are Badge's own emphasis tones. Uppercase is dropped in Persian.

## Usage

**Use when:** Short status on an item: New, Sold out, Paused, “in 2 days”.

**Don’t use when:** Don’t use for clickable filters (Chip) or messages longer than three words.

The native TypeScript `BadgeProps` contract supports span refs, DOM/ARIA attributes and
consumer class/style overrides. The seven tones use semantic Tailwind utilities; native CSS
preserves Persian typography and forced-color outlines.
