# Vendra — Brand and storefront guide

The detailed rules behind the design system: the reference tenant, voice, visual foundations, interaction, accessibility, SEO and the release checklist. For an overview of the repo and package, see [readme.md](../../../readme.md).

## Reference tenant: Vendra Florist

**Vendra Florist** (Persian: **گل‌فروشی وندرا**) is a modern florist studio: hand-tied seasonal bouquets, dried arrangements and potted plants, sold in-store and online. The brand is **bilingual — English and Persian (فارسی)** — and every surface must work left-to-right and right-to-left.

> **Logo:** an arch mark (italic *V* inside a rounded-top arch; Persian: و) plus a wordmark — "Vendra" in Instrument Serif over "FLORIST" in spaced Jost caps (Persian: وندرا over گل‌فروشی, Vazirmatn). Two lockups: **horizontal** (`logo-horizontal*.png`) for the site header, emails and anything under 120px tall; **stacked** (`logo-stacked*.png`) for social, packaging, footer and print. The mark alone (`logo-mark*.png`) is for favicons, app icons and sizes under 40px. Colour: peony mark + ink name on light surfaces; `-light` versions (blush mark + petal name) on ink or stem. These are the Vendra Florist (default tenant) logos only — other tenants supply their own (see *Tenant themes* in `readme.md`). Never recolour outside these, rotate, outline or add effects. Vector source: `public/assets/logo-source.html`; social images and app icons: `public/assets/brand-export-source.html`. Persian name: گل‌فروشی وندرا (confirmed).

**Original brief (from the source repo):** "Store florist with bohemia stylish; multi language (english, persian)".

## Store contact
- **Address:** Azimiyeh, Karaj, Alborz province, Iran (fa: ایران، استان البرز، کرج، عظیمیه)
- **Phone:** +98-9129333034 · `tel:+989129333034`
- **WhatsApp:** +989129333034 · https://wa.me/989129333034
- **Instagram:** @misaf1990
- **Map pin:** `studio` in `src/storefront/store/store-config.js` (sample; replace with the studio's door)
- **Hours:** daily 08:00–22:00 (fa: همه‌روزه ۰۸:۰۰ تا ۲۲:۰۰)
- Phone numbers and handles always render LTR (`dir="ltr"`) inside Persian text.

## Scope
This system covers the **customer-facing storefront** only. Admin tasks (products, orders, currency, delivery rules, hours) are managed in a separate framework, so don't design admin screens here. The storefront reads those settings as data.

## Delivery rules
The reference store keeps zones and fees in `src/storefront/delivery/delivery-zones.js`, slots in `src/storefront/delivery/delivery-schedule.js`, and currency in `src/storefront/store/store-config.js`. **Current values are SAMPLES — replace with the real ones.**
**Iran (IR)** — fees in Toman; time slots 08–12, 12–16, 16–20 and 20–22 (the shop is open 08:00–22:00):
- **Karaj central** (Azimiyeh, Gohardasht, Mehrshahr…): 80,000; same day if ordered before 18:00
- **Karaj outer** (Fardis, Mohammadshahr, Kamalshahr): 120,000; same day before 16:00
- **Alborz province** (Hashtgerd, Nazarabad, Savojbolagh): 180,000; same day before 14:00
- **Tehran:** 250,000; same day before 12:00
- **Free delivery** in the Karaj zones for orders of 5,000,000 or more

## Product categories
Bouquets · Flower boxes · Arrangements · Roses · Luxury · Orchids · Houseplants · Gift sets · Bridal · Wedding car · Floral stands · Sympathy
(fa: دسته‌گل · باکس گل · گل‌آرایی · رز · لاکچری · ارکیده · گیاهان آپارتمانی · ست هدیه · دسته‌گل عروس · ماشین عروس · استند گل · ترحیم)

## Content fundamentals

**Voice:** a warm, unhurried florist talking across the counter. Poetic in headlines, plain and helpful in UI. Seasonal and fresh; short, confident sentences — never twee or rustic.

- **Person:** "we" for the studio, "you" for the customer. *"We write every card by hand."* Persian uses polite **شما**, never informal تو.
- **Casing:** sentence case everywhere (`Add to bag`, not `Add To Bag`). Only eyebrows / badges are UPPERCASE + tracked — and never in Persian (Persian has no case; letter-spacing breaks joining).
- **Headlines:** short, two beats, the second often in italic serif: *"Wild things, gathered."* · *"Dried & everlasting."* Persian: «گل‌های وحشی، دسته شده.»
- **Body:** concrete sensory detail over adjectives — stems, paper, twine, growers, morning. *"Hand-tied each morning from what the growers bring in."*
- **UI labels:** verbs, 1–3 words: `Add to bag`, `Place order`, `Keep browsing`. Bag, not cart.
- **Empty / error states:** gentle and human: *"Your bag is empty — for now."* · *"Enter a full postcode."* No exclamation marks, no blame.
- **Numbers:** Persian UI uses Persian digits (۱۲۳) and ٬ separators via `toLocaleString('fa-IR')`; prices in **Toman (تومان) by default**. The store has **one active currency**, which the admin can change (Toman and Rial are built in; any other currency, such as USD, EUR or AED, needs the store's own rate in its `currencies` table, and `money()` refuses a currency it has no rate for). Always format prices through a single `money()` helper — never hard-code "Toman" in copy. Label position: Persian labels always follow the number (۴٬۲۰۰٬۰۰۰ تومان); in English, symbol currencies go first ($42.00) and word currencies go after (4,200,000 Toman). Phone numbers & emails stay LTR inside RTL (`dir="ltr"` on the field).
- **Dates:** Dates in Persian use the Shamsi calendar with Persian digits. Show the other calendar alongside when a customer picks a date. Persian full dates read weekday، day month year («سه‌شنبه، ۷ مهر ۱۴۰۵») — build them with `dates.fullDate()`, never Intl weekday + year in one call.
- **Time ranges in Persian:** when a time range is written in Persian (۰۸:۰۰ تا ۲۲:۰۰), wrap each time in Unicode FSI/PDI marks (`\u2068 … \u2069`) so the order can't flip.
- **Emoji:** never. **Brand name:** "Vendra Florist" / «گل‌فروشی وندرا» in full; "Vendra" / «وندرا» alone is fine in running copy. Never "Boho" — that name is retired.
- **Unicode ornaments:** none; use the em dash and middle dot (`Seasonal · 15 stems`) as separators.
- **Translation:** write each language natively, don't mirror sentence structure. Persian copy runs ~10–20% longer; layouts must allow it.

## Visual foundations

**Mood:** a modern flower studio — clean petal-white space, one confident peony pink, deep stem green. Fresh and crisp, not rustic.

- **Colour:** light mode only. Petal-white surfaces (`--petal-50` #FBF8F6 page, `--white` cards), green-black ink text (`--ink-900` #17211C). The single action accent is **peony** (`--peony-500` #C8405F) with white text; accent text on light surfaces uses `--text-accent` (peony-600). Secondary botanicals — leaf, blush, pollen, lilac — are for badges and status only. Deep stem green (`--stem-900`) for brand moments.
- **Type:** *Instrument Serif* display (400, tight 1.05, −0.015em tracking, italic for one accent word per heading) + *Jost* body (400/500). Sizes come only from the scale `--text-2xs…5xl` (11, 12, 14, 16, 18, 22, 28, 36, 48, 64, 88px at the default 16px, declared in rem so text follows the visitor's browser font size; heading `clamp()` bounds use rem too); `2xs` is for tab-bar labels and counts only. Persian glyphs fall through automatically to *Vazirmatn* (display at 500–600 and body) — one font stack serves both languages. Set `data-lang="fa"` (with `lang="fa" dir="rtl"`) on the root to switch Persian metrics: taller line-heights (body 1.9), zero tracking. No italics in Persian.
- **Spacing:** 4px base — `--space-1…10` (4–128px) plus the half steps `--space-4h` (20px) and `--space-5h` (28px), all declared in rem; sections breathe (96px between blocks, 64px hero padding). Max container 1240px, 24px gutter. Use the scale for all padding, margin and gap; the only literals allowed are 1–3px optical nudges and measured geometry (icon indents, chevron room). No 2px half-steps (6/10/14/18px). Control heights are tokens too: `--control-h-sm` (36px: small buttons, tags), `--control-h-md` (48px), `--control-h-lg` (56px), `--control-h-input` (= `--control-h-md`: inputs and selects line up with medium buttons) and `--tap-min` (44px: steppers, medium icon buttons, every minimum tap target).
- **Signature motif — the rounded-top frame:** hero and product imagery sits in a tall frame with a 160px top radius and 8px bottom corners (`--radius-arch`) — a modern nod to Persian doorways, not a full boho arch. Use it for hero and product imagery only; everything else (journal, category, grids) uses soft 8px frames or full-bleed. At most one circle per collage.
- **Corners:** buttons, tags, steppers = pill. Inputs 4px. Cards 8px. Dialogs 16px.
- **Cards:** white fill + 1px `--border-subtle` hairline, no shadow (default); `sunken` petal-100 fill for summaries; `raised` soft shadow only for floating things.
- **Borders:** 1px hairlines in petal-200/300; ink (`--border-strong`) for selected / outlined emphasis.
- **Shadows:** ink-tinted, low and diffuse. Reserved for dialogs, toasts, floating icon buttons.
- **Backgrounds & imagery:** flat petal-white backgrounds; photos go full-bleed or inside an arch frame. Client photos were removed to save storage; all images use `public/assets/placeholder.svg` until replaced. Their look: soft natural daylight; blush, ivory, peach and peony-pink flowers with fresh greens; clean pale walls and marble; satin ribbons and paper wraps; plenty of negative space; square 1254px originals. New imagery should match — never cool, high-contrast or saturated. Crop to 4:5 for product and category tiles. Use the striped placeholder only when no photo exists.
- **Real studio product photos** (removed; placeholders in use) are shot differently from the category imagery: a deep dark studio backdrop (all placeholders are light petal; the arch shows `--petal-100` while photos load), cream and gold classical columns as plinths, saturated violet, blue, orchid-pink and crimson flowers, 3:4 portrait. Use them for product tiles and detail pages; keep the soft daylight category photos for category and marketing surfaces.
- **Transparency & blur:** only the sticky header (88% petal-50 + 10px blur) and the dialog overlay (ink 42% + 6px blur).
- **Motion:** gentle ease-out (`cubic-bezier(.22,.61,.36,1)`), 140/240/480ms. Fades and 12px rises; image zoom 1.04 on hover. No bounces, no springs, no parallax.
- **Hover:** peony fills deepen one step (peony-500→600); outlines fill with ink; ghosts get a petal-200 wash; links use `--accent-hover`.
- **Press:** translateY(1px) + one more step darker. **Focus:** 2px lilac ring, 2px offset; on `--surface-inverse` (footer, toast, announcement bar) add `.ag-on-inverse` so the ring switches to `--focus-ring-on-inverse` (lilac-300, 3:1).
- **Light only:** no dark mode. Use semantic tokens (`--surface-*`, `--text-*`) — tenant themes (`data-tenant`) depend on it.
- **Mobile first:** most customers arrive from Instagram on a phone. Breakpoints: mobile < 768px, tablet 768–1023px (menu header, no tab bar), desktop from 1024px. On mobile: 16px page gutters; a bottom tab bar (Home · Shop · WhatsApp · Bag) with safe-area padding; a sticky add-to-bag bar on product pages; horizontal snap-scrollers instead of wide grids; a 2-column product grid (12px column gap); display type at about half the desktop size (hero 48px, section titles 36px); every touch target at least 44px.
- **Home first screen:** no decorative hero. A slim band carries the headline, when an order placed now arrives ("Order by 18:00 for same-day delivery in Karaj", or the next delivery day after the cut-off) and the shop button (same-day designs while today is open); this week's designs follow straight away, then occasions. A seasonal campaign (Nowruz, Yalda, Mother's Day) may take a banner when it has something time-bound to say.
- **RTL:** all layout uses logical properties (`padding-inline`, `inset-inline-end`). Directional icons (arrows, chevrons) mirror via `.ag-flip-rtl` — the Icon component does this automatically.

## Iconography

- **System:** [Lucide](https://lucide.dev) line icons, bundled locally (`src/design-system/components/Icon/icon-svgs.js`, Lucide 0.460.0; no network — add new icons to that file) and rendered via CSS mask by the `Icon` component so they inherit `currentColor` (in forced-colour modes they take the system text colour instead). **Substitution flag:** no brand icon set was provided; Lucide's thin, rounded line style was picked to match the hand-made mood.
- **Style:** outline only, 2px stroke, 16–22px. Ink colour by default; peony (`--text-accent`) only for small value-prop icons.
- **Common glyphs:** flower-2, leaf, sprout, heart, shopping-bag, search, user, truck, gift, calendar, map-pin, arrow-right, chevron-down, x, plus, minus, check.
- **No** emoji, icon fonts, PNG icons or unicode glyph icons.

## Links vs buttons

- **Navigation is always `<a href>`**: header, menu, footer, product/category/blog cards, tab bar, "View all", "Back to shop". Middle-click, Ctrl/Cmd-click and "copy link" must work.
- **Actions are `<button>`**: add to bag, favourite, open search/menu, submit, change language or theme, sign out.
- Components: `Button`, `IconButton`, `CategoryCard`, `BottomTabBar` items and `ProductCard` take `href` and render `<a>`; without it they render a real `<button>`. Never put `onClick` on a `<div>`.
- **ProductCard**: the product name is the one link, stretched over the whole card (`::after`, inset 0). Its accessible name is `linkLabel` (default `name — price`). The favourite button sits above it (z-index 2). The whole card shows the focus ring (`:focus-within`, 8px radius). `onClick` goes on the link and is never `preventDefault`-ed inside the component.
- **Toast**: never the click target itself. Put the follow-up in `action` (`{label, href | onClick}`), e.g. "View bag".

## Routing & URLs

The storefront owns path and query rules in `src/storefront/shell/routing.js`. The `VF_SEO` module in `src/storefront/shell/seo.js` renders metadata tags.

- Scheme: paths under the app's path, `<lang>/<screen>/<id>/` — `en/`, `fa/shop/boxes/`, `en/product/VF-7K2M4Q/`, `en/journal/<postId>/`, `fa/policy/shipping/`, `en/track/<order>/`, `en/moment/<momentId>/`. Home has no screen segment; every path ends in `/`, so a static host serves each from its own `index.html`. The path says which page it is; the query only carries state on it (`?sort=low`, `?step=delivery`, `?q=…`), and pages with query state are noindex or canonicalize to the bare path.
- `VF_ROUTES` lists the storefront screens. The router also recognizes legacy screen names such as `moment`.
- Every screen name and identifier must match `/^[\w:-]{1,40}$/`. Moment ids must be digits only. An unknown screen, an invalid or extra segment, or a product, post, or moment with no valid id becomes `notfound` and keeps the language.
- `vfReadRoute(url)` parses a URL, `vfRouteUrl(route)` writes its path and query, and `vfRoutePath(route)` writes just the path. `vfAppBase()` gives the storefront base path and `vfInApp(url)` checks whether a link belongs to the storefront.
- History: `pushState` when the screen changes, `replaceState` when only the language (or an in-page filter) changes, and handle `popstate` for back/forward.
- `headTags({title, description, image, url, locale, type, alternates:{en,fa}, noindex})` returns `<title>`, the meta description, `og:*`, `twitter:*`, the canonical link, hreflang en/fa/x-default and robots as data; `syncHead(…)` applies them to the document and `headHtml(…)` writes them as HTML, which the build puts in every prerendered page.
- **noindex** (`noindex, follow`, no hreflang): bag, checkout, confirm, account, track, saved, search, notfound, error.
- **track** takes an optional `id` = order number (`en/track/VN-10522/`, SAFE pattern). With a known id it shows the order page (`src/storefront/orders/tracking/`); otherwise a not-found state (sign in / Your orders, WhatsApp). Always noindex.

## Accessibility (WCAG 2.2 AA)

- **Screen change**: move focus to the page's `h1` (`tabindex="-1"`; the ring is suppressed by `:where(h1,h2,h3,main)[tabindex="-1"]:focus`). The same applies to step changes (bag → payment, phone → code). Announce the new page title in the LiveRegion.
- **Validation**: on a failed submit, move focus to the first invalid field.
- **Field errors**: `<div class="ag-field">` → `<label for>` (label text only) → control → `<span id="{id}-hint" class="ag-field__hint">`. The control gets `aria-describedby="{id}-hint"` whenever there's a hint or error, plus `aria-invalid` and `aria-errormessage="{id}-hint"` when there's an error. The error never goes inside the label. ChoiceGroup does the same with `<fieldset><legend>` (`legend` prop) on the radiogroup. Checkbox and Radio take `hint`/`error` too.
- **Skip link**: `<SkipLink>` is the first element in the page, pointing to `#main` (the `<main>` element). It's hidden until focused, then shows as a pill on the inverse surface.
- **Live region**: one `<LiveRegion>` mounted at load (`role="status"`, polite, `.ag-sr-only`) for page changes, "Added to bag" and filter counts. Use assertive for failures only.
- **Focus**: all `.ag-*` controls and any plain `a`, `button`, `[role=button]`, `summary` or `[tabindex]` get `2px solid var(--focus-ring)` at a 2px offset on `:focus-visible`.
- **Dialog**: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to the title. Focus moves inside on open (`initialFocus` selector, else the first control, else the close button). Tab and Shift+Tab stay inside, Esc closes, focus returns to the opener, and the page behind can't scroll.
- **Touch targets**: at least 44px (tab bar, stepper circles, footer and TOC links).
- **Contrast**: see the *Contrast* card in Colors. Every text token passes 4.5:1 on the surfaces it's used on. `--ink-500` / `--text-muted` (#59655E) passes on `--surface-muted`. Form-control edges (inputs, choice tiles, steppers, switch track, slider track) use `--border-input` #808B83 for 3:1; `--border-default` is for dividers only. Non-text accent indicators (active tab line, slider, current order step, saved heart) use `--text-accent`, because `--accent` is only guaranteed 4.5:1 against white text, not 3:1 on page surfaces (tenant accents can fail it) — it is for button fills only. `--text-subtle` (about 2:1) is **decorative or disabled only, never readable copy**; placeholders now use `--text-muted`. `--warning` and `--info` are icon/border colours (3:1); the text beside them uses `--text-body`.

## Payments

- **Each way to pay is a feature the store turns on**: online (the bank's page and back), card-to-card, pay on delivery (in the zones it lists), account balance, and WhatsApp confirmation. The store lists the ones it offers, in its order, with each one's settings (`commerce.PaymentMethod`; the sample store's `VF_STORE.paymentMethods`); `commerce.paymentOptions` says which of them this order can use and why not. The checkout shows a choice only when there are two or more, starts on the first usable one (the balance, when it covers the order), and with none usable (pay on delivery outside its zones) says so and offers the phone. The bag's note, the terms and privacy text, the accessibility statement and the account's Balance tab follow the same list.
- **PCI DSS**: the storefront never collects card numbers. Online payment happens on the bank's page; card-to-card sends only the last 4 digits and the tracking number the customer types, as a transfer reference.

## Store features

A store turns on only the parts it runs, the way it picks its payment methods. Nothing it has turned off shows anywhere: no link, page, field or sentence about it.

- **Features** (`commerce.STORE_FEATURES`; the sample store's `VF_STORE.features`): promo codes (the bag's code field and its discount), same-day delivery (off: the first delivery day is tomorrow, and the same-day filter, hints and policy wording go), the weddings page, the journal and its posts, occasion reminders (the account tab), and the home page newsletter. A turned-off page is a 404; the menu, header, footer and policy text leave it out.
- **Add-ons** follow the store's add-on list: no add-ons, no extras on the product page; no handwritten card, no card messages in the bag.
- **Languages** (`VF_STORE.languages` in switch order, with `VF_STORE.defaultLanguage` for the default): with one, the language switch is hidden, links in the other language open in this one, and hreflang lists only it.
- **Contact channels**: the phone is required; WhatsApp, Instagram and email are optional. Without WhatsApp its buttons, the tab bar's chat tab and the WhatsApp payment method go too.

## Storefront release checklist

- [ ] Tenant logos (header, compact and inverse footer), app icons, bilingual manifests and localized share images use approved brand assets. Check EN/FA and phone/desktop; see [tenant onboarding](tenant-onboarding.md).

- [ ] Product pages show price and availability. Paid add-ons are never pre-selected.
- [ ] Every navigation is a real `<a href>` using the URL scheme above; back/forward, reload and deep links restore the screen.
- [ ] Unknown or invalid URLs show the 404 screen with `noindex, follow`; noindex screens are excluded from the sitemap.
- [ ] Each indexable screen has a unique title and description, a canonical link, hreflang en/fa/x-default and og/twitter tags.
- [ ] Keyboard only: skip link, visible focus everywhere, dialog focus trap and return, focus moves to the h1 on screen change and to the first error on submit.
- [ ] Screen reader (VoiceOver and TalkBack, EN and FA): field errors are read with their field; page changes and "Added to bag" are announced.
- [ ] Contrast card passes; no `--text-subtle` used for copy.
- [ ] Persian: no italics, Persian digits, time ranges wrapped in FSI/PDI, mirrored layout.
- [ ] Persian dates read weekday، day month year; Esfand clamps to 29 in non-leap years.
- [ ] Policy pages (Shipping & delivery, Returns & refunds, Privacy, Terms, Accessibility) have the real text, with no SAMPLE banners; they're linked from the footer.
- [ ] Only the store's real payment methods are listed (`paymentMethods`), each with its real settings; no card numbers are collected or logged.
- [ ] Only the features, languages and contact channels the store runs are on (`features`, `languages`, `whatsapp`/`instagram`/`email`).

## Components

All text comes in through props (no hard-coded copy). Numbers are passed pre-localized (Persian digits for fa). Photos take a URL or a photo object (`Picture`: `srcSet`, AVIF/WebP `sources`, `width`/`height`, a blurred `placeholder`; `commerce.imageFromApi` builds it from an API Multimedia record) and load lazily; `priority` loads the first ones a page shows at once. Motion respects `prefers-reduced-motion`. Each component's `README.md` has usage and its `.d.ts` has every prop.

**Basics**
- **Icon:** Lucide glyph via CSS mask. Inherits `currentColor`; arrows and chevrons mirror in RTL.
- **Button:** `primary` (accent fill, one per view), `secondary` (ink outline), `soft`, `ghost`. Sizes sm/md/lg; `iconStart`/`iconEnd`; `href` renders `<a>`.
- **IconButton:** ghost / secondary (outlined 44px circle) / raised (white, shadowed — over photos). `active`, `count`, `href`; `inverse` on dark surfaces (footer, consent banner).
- **Badge:** neutral, accent, success, warning, info, danger, solid (status tones shared with Alert and Toast). Uppercase in EN, never in FA.
- **Chip:** filter chip; `selected` fills with ink.
- **FilterBar:** the filters that are on, each a "Remove …" button, then "Clear all"; focus moves to the next filter after a removal, and the app moves it when the bar goes.
- **Card:** default (white + hairline), `sunken`, `raised`.
- **ArchFrame:** image window on `--radius-arch`.
  - `shape`: arch, circle or soft. `ratio`: 4/5, 3/4, 4/3, 1/1 or `fill`.
  - `tone="product"`: plain backdrop behind product photos while they load.
  - `size="thumb"`: 44–56px list thumbnail.
  - `ring`: border for hero collages. `zoomOnHover`: 1.04 zoom on hover.
- **SkipLink:** first element on the page, pointing to `#main`.
- **DetailList:** label/value rows (order details).

**Forms**
- **Field:** `useField` (ids and `aria-*` wiring) and `FieldMessage` (hint or error), the base every control below is built on.
- **Input:** label, hint, error (wired with `aria-describedby`), `iconStart`, `multiline`.
- **PhoneInput:** Input for phone numbers: tel keypad, autofill (`autoComplete="off"` for a recipient), left to right in Persian; `onValueChange(number, isMobile)` gives Latin digits.
- **CodeInput (customer sign-in):** one-field one-time code: digits only, Persian digits accepted, SMS autofill and Web OTP (Chrome on Android fills it from an SMS ending `@<domain> #<code>`); `onComplete` never submits by itself, so a form that submits on completion says so in its hint.
- **ResendCode (customer sign-in):** "Send a new code" after a wait that runs on the clock (right after a trip to the SMS app), time left in the page's digits, one polite status when it ends.
- **PromoCodeField (pricing):** a discount code with Apply inside the field's end (no `<form>` of its own: Enter applies), then the applied code with Remove; focus goes to the field when a code is refused or removed, to Remove when one applies.
- **ErrorSummary:** after a failed submit, "Check 2 details to continue." in a danger Alert with a link to each field in form order (scrolls it to the middle and focuses it). Focus it after the submit; with one error, focusing that field is enough. Every storefront form has one: bag, contact, weddings, sign-in, the account's address and reminder editor and its profile.
- **LocationPicker (storefront delivery):** centre-pin map for the delivery point (drag, tap, arrow keys, "use my location"); the app passes `loadLeaflet()` and tiles, and `onFail` switches to a typed address.
- **Select:** same field pattern, with `options`.
- **SearchField:** Input's look with a search icon and a clear button; Esc clears, Enter calls `onSubmit`.
- **Checkbox**, **Radio** (with `description`), **Switch**.
- **QuantityInput:** pill −/+ with a `format` hook for Persian digits.
- **ChoiceGroup** + **ChoiceTile:** radio-like tiles in a `<fieldset>`, with roving focus (both in `src/design-system/components/ChoiceGroup/`).
- **RangeSlider:** two handles (or one), swaps sides in RTL.
- **DatePicker:** Shamsi/Gregorian toggle with year/month/day selects; shows the equivalent date in the other calendar.

**Navigation**
- **Tabs:** underline or pill style, roving tabindex.
- **LanguageSwitch (storefront shell):** configured language options, illustrated by EN / فا.
- **Accordion:** single or multiple panels open.
- **Stepper:** checkout steps; `compact` on phones.
- **BottomTabBar:** mobile Home · Shop · WhatsApp · Bag, with safe-area padding.
- **NavLink:** `header`, `footer` and `menu` styles.
- **MenuList:** titled list of NavLinks.
- **SectionHeader:** title + accent word, eyebrow, level h1–h3, action slot, prev/next arrows.
- **Carousel:** scroll-snap row (`perView`, `perViewMobile`); `ref.scrollPrev()`/`scrollNext()`.
- **PlacesMap:** read-only map of labelled places (studio, saved addresses); markers open their place by click, Enter or Space; the app passes `loadLeaflet()` and tiles.
- **Breadcrumb:** where a page sits (shop › category › product); the last item is the current page.
- **Pagination:** numbered pages with gaps, as links (`href(page)`) or in place (`onChange`); Persian digits under `fa`.
- **LoadMore:** "Showing 4 of 6" status (a polite live region), progress bar and a "Show more" link to the next page; pair with `commerce.page`.

**Feedback and overlays**
- **Dialog:** focus trap, Esc closes, returns focus, locks scroll.
- **Toast:** success, info, warning, danger. Follow-up actions go in `action`.
- **Tooltip**, **Skeleton**.
- **Spinner:** a ring for a short wait; a polite status unless `decorative` (Button's `loading` uses it).
- **Meter:** a value towards a target (spend left before free delivery), with label and value text.
- **Alert:** neutral, warning, danger, success; `action` slot.
- **EmptyState:** icon disc, eyebrow, title + `titleAccent`, body, actions.
- **AnnouncementBar:** dismissible top strip.
- **OfflineNotice:** once per app, under the header: a slim band while the connection is down, then "You’re back online." for a few seconds; an always-present polite live region, empty while online.
- **ErrorBoundary:** wraps a secondary part (recently viewed, a map): if it fails while rendering, a quiet note with Try again replaces it and the page carries on; `onError` reports it, `resetKey` clears it. The 500 page (`?view=error`) offers a retry, the way home and the phone.
- **LiveRegion:** one polite `role="status"` per page.

**Commerce**
- **ProductCard (Catalog):** a stretched link over the whole card, a favourite button above it, badge, arch or soft frame, crossfade to the second photo on hover.
- **Picture:** one photo at the width the layout shows it: `srcSet`, AVIF/WebP `sources` in a `<picture>`, `width`/`height` so the space is kept, a blurred placeholder until it loads, lazy unless `priority`. Every photo component renders it.
- **Price:** the app formats the amounts (`format.money`); a reduced price follows its struck-through `compareAt`, read as "Was … Now …". ProductCard, LineItem and OrderSummary (every amount) render it, and the sticky bars' totals use it.
- **TrustSeal (storefront shell):** the store's eNamad and Samandehi seals in the footer, with the link and image URLs as the issuers' panels give them and `referrerPolicy="origin"`; the seal's name shows when the image doesn't load.
- **PaymentStatus (checkout):** the trip to the bank's gateway and back: redirecting (a real form, GET or POST, that also submits by itself), verifying, then paid, cancelled, failed or pending. Pending (money taken, not confirmed) tells the customer not to pay again; focus moves to each new answer.
- **StockStatus (Catalog):** in stock, "Only 2 left", "Back on 12 October" (Shamsi in Persian) or sold out, from `commerce.stockStatus(product)`; ProductCard shows it under the price unless the product is in stock.
- **CategoryCard (Catalog):** 4:5 tile with name and count.
- **BlogCard (Journal):** journal post card.
- **PaymentCard (checkout):** card-to-card transfer details.
- **LineItem (cart):** `lg` bag row with stepper and remove, or `sm` summary row; `unavailable` and `busy` states.
- **Gallery:** product photo carousel.
- **OrderTimeline (order tracking):** 5-step order status.
- **OrderSummary (pricing):** lines plus totals.
- **AddressCard**, **ReminderRow** (customer account): account tabs.

**Helpers** (not components)
- `src/design-system/utils/cx.js` → `cx(...names)`: joins class names and skips empty values.
- `src/design-system/utils/format.js` → `.format`: `CURRENCIES` (the fixed ones: Toman and Rial), `money(n, {currency, lang, currencies})` (throws for a currency without a rate), `number()`. An ES module: `import {format}` from the package; the storefront imports it.
- `src/design-system/gallery/commerce-adapter.js` → `.commerce`: storefront rules as pure functions taking the tenant's data: delivery zones, days and slots, totals with promo and balance discounts, summary rows, text placeholders, the Checkout request and Vendra API adapters. The gallery uses this entry point to demonstrate rules from the owning storefront capabilities.
- `src/design-system/utils/dates.js` → `.dates`: `j2g`, `g2j`, `fullDate`, `dayMonth`, `monthNames`, `iso`/`fromIso`, `digits`. An ES module, like `format.js`.
- `src/storefront/shell/seo.js` → `VF_SEO` and `src/platform/browser/page-focus.js` → `VF_NAV`: storefront modules; see *Routing & URLs* and *Structured data*.
- `src/communications/templates/email/email-templates.js` → `VF_EMAIL` (an ES module export, as is `VF_NOTIFY` from `notifications.js`): `render(event, customer, vars, order)`. Theme it with `vars.theme` = `'default'`, a tenant slug or the palette from `VF_EMAIL.themeFromCSS(el)`.
- `format`, `dates` and `commerce` also hang off `window.VendraDesignSystem` (as `AG_FORMAT`, `AG_DATES` and `AG_COMMERCE`) for the guideline cards, set only in `src/design-system/gallery/card-runtime.js`; the storefront and the package import them, and `tools/app-dependencies.mjs` fails any other `window.VF_*` or `window.AG_*` access.

### Intentional additions
These came from the source system, which authored a standard set plus:
- **Icon:** Lucide wrapper with RTL mirroring.
- **QuantityInput**, **ProductCard** and **CategoryCard:** commerce needs.
- **LanguageSwitch:** shell language selection when multilingual support is enabled.
