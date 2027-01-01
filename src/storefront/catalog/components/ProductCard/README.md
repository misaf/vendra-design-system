# ProductCard

Catalogue tile with a 4:5 arch-framed image, a product name or identifier, a muted subtitle and a price. Use in grids of 3–4. The name is the link (`href`) or, with only `onClick`, a React Aria button.

```jsx
<ProductCard
  name="VF-7K2M4Q"
  subtitle="Seasonal · 15 stems"
  price="$68"
  badge="New"
  onFavorite={fav}
/>
```

`frame="soft"` for dense grids; pass pre-formatted, localized price strings.

Pass `nameKind="title"` for a product name. Persian titles use Vazirmatn even when the name consists entirely of digits. Cards default to `nameKind="identifier"` for product codes such as `VF-7K2M4Q`.

Pass `href` (product URL): the name becomes `<a href>` stretched over the card; `onClick` goes on that link (never preventDefault-ed inside). `linkLabel` defaults to `name — price`. Without href, `onClick` renders a real `<button>`. Favourite stays clickable above the link; focus ring covers the card (8px radius).

With `href`, `onClick` runs on the native click capture event so callers can cancel pointer or Enter navigation with `preventDefault()`. Uncancelled callbacks retain native navigation. The callback runs once per activation; favorite actions remain separate.

## Usage

**Use when:** Product grids, related products and Carousel rows. Sold out: `badge` + `badgeTone="neutral"`. Loading: `<Skeleton shape="card"/>` at the same size.

**Don’t use when:** Don’t use for bag rows (LineItem) or editorial images (ArchFrame).
