# VendraProvider

Sets the language, the router and the overlays' density for every component below it, once, around the app. A nested `VendraProvider` changes only the props it is given and keeps the outer ones.

```jsx
<VendraProvider locale={lang === 'fa' ? 'fa-IR' : 'en-US'}>
  <App />
</VendraProvider>
```

- **Built-in wording:** components that name their own buttons or labels (Dialog's close button, Carousel's previous/next, QuantityInput's −/+, DatePicker's calendar, PaymentCard's copy, and so on) use the English or Persian wording in the component's own `messages.js` (`components/<Name>/messages.js`), so a Persian page never falls back to English. A component's props (`closeLabel`, `labels`, …) still win.
- **React Aria's locale:** it wraps React Aria's `I18nProvider`, so number and date formats and keyboard direction follow `locale`. Components that follow the page's `lang` attribute (QuantityInput, RangeSlider, Select, Tabs, RadioGroup, ChoiceGroup) still do.
- **Another language or other wording:** pass `messages`, keyed by locale tag or base language and then component. Each label checks the exact locale (such as `pt-BR`), its base language (`pt`) and English. Provider wording takes precedence over built-in wording for the same tag.

```jsx
<VendraProvider
  locale="ar-AE"
  messages={{ar: {Dialog: {close: 'إغلاق'}, Carousel: {previous: 'السابق', next: 'التالي'}}}}
>
```

**Router:** pass the app router's `navigate` so the components' links (`Button href`, `NavLink`, `ProductCard`, `BottomTabBar`, `CategoryCard`, …) navigate client-side instead of reloading the page, and `useHref` when routes need a base path:

```jsx
'use client';
import {useRouter} from 'next/navigation';

export function Providers({locale, children}) {
  const router = useRouter();
  return (
    <VendraProvider locale={locale} navigate={router.push}>
      {children}
    </VendraProvider>
  );
}
```

Use this rather than importing React Aria's `RouterProvider` yourself. `react-aria-components` and `@internationalized/date` are peer dependencies, so your app and the components share one copy and its contexts. A nested `VendraProvider` without `navigate` keeps the outer router.

**Density:** `data-density="compact" | "comfortable" | "tv"` on any container rescales the spacing, control heights, tap minimum, focus ring and type scale inside it (`tokens/spacing.css`; comfortable is the default). Dialogs, the Lightbox and the Select and DatePicker popovers open at the end of `<body>`, outside that container, so give them the same density with a nested provider:

```jsx
<VendraProvider density="tv">
  <main data-density="tv">…</main>
</VendraProvider>
```

Without a provider, components use React Aria's locale (an `I18nProvider` higher up, or the browser's) and plain links.

**Analytics:** pass `onEvent` to receive the events the components report: FilterBar (`filter`, removed or cleared), PaymentStatus (`payment_result`), customer sign-in ResendCode (`code_resent`) and LanguageSwitch (`language_switch`). They come in the shape of `analytics.event` (`components/utils/analytics.js`), which lists every storefront event and keeps each to its own parameters, so a name, phone number or card message can't reach a report. The app reports its own events (product views, the bag, checkout, placed orders and verified purchases) with the same helper, turning Toman amounts into an ISO currency with `analytics.inCurrency` (Rial, `IRR`, for Toman), and sends them to its own backend once the visitor has accepted analytics.

```jsx
import {VendraProvider} from '@vendra/ui/VendraProvider';
import {analytics} from '../../utils/analytics.js';

const send = event => consented() && queue.push(event);

<VendraProvider locale={locale} onEvent={send}>
  …
</VendraProvider>;

// In the app's own code:
send(analytics.event('view_item', {items: [{item_id: product.code, price: product.price}]}));
```

