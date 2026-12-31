# SectionHeader

Section title row: title + optional italic accent word, with actions on the same bottom-aligned line.

```jsx
const carouselRef = React.useRef();
const [scroll, setScroll] = React.useState({canPrev: false, canNext: true});

<SectionHeader
  eyebrow="Shop by"
  title="Every"
  accent="occasion"
  action={<Button variant="ghost" size="sm" iconEnd="arrow-right">See all</Button>}
  onPrev={() => carouselRef.current.scrollPrev()}
  onNext={() => carouselRef.current.scrollNext()}
  canPrev={scroll.canPrev}
  canNext={scroll.canNext}
/>
<Carousel ref={carouselRef} onScrollStateChange={setScroll} label="Occasions">…</Carousel>
```

The title size follows `level` (h1–h3, default h2) and the available container width.
`SectionHeaderProps` is exported from the design-system entry point; `ref`, `className`,
`style` and DOM attributes target the outer div, while `id` labels the heading. Arrow labels
follow the provider locale unless explicitly supplied with `prevLabel` and `nextLabel`.
Each arrow is disabled when its callback is absent or its corresponding `canPrev`/`canNext`
flag is false.

## Usage

**Use when:** Title + optional link at the top of a page section.

**Don’t use when:** Don’t use as the page h1 on every section, or without content below it.
