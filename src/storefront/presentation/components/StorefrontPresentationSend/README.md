# StorefrontPresentationSend

Storefront organism for the presentation send/share dialog. Receives a nullable send descriptor (title, body, code, URL, QR label, WhatsApp URL, length warning, copy availability/status and copy/print callbacks), localized action labels and a close callback explicitly from the View.

Owns dialog, memoized QR rendering, tag/code, warning/body and share/copy/print action composition. Presentation logic retains link construction, quoted options, customer/stock state, length validation, clipboard capability and writes, browser printing and closing. The existing shared `vfQrPath` helper remains the QR encoder. The copy button owns success feedback and clears its timer when the link changes or the dialog closes. This organism owns no customer state and never imports page logic.

Preserve classes, dialog width, safe external-link attributes, QR viewBox/path and oversized-link suppression. Verify product/shortlist/order links, selected options, copy feedback, clipboard absence, printable tags, oversized warnings, close/focus return, bilingual accessibility and responsive/touch rendering.

Print-only page styles remain in `features/counter/styles.css`: keep the hiding selector less specific than the tag reveal and remove non-tag page roots from print layout to avoid blank or repeated pages. Screen dialogs must restore after print media ends.

`StorefrontPresentationSend.spec.mjs` covers QR/code rendering, safe WhatsApp attributes, copy/print callbacks, absent capabilities, oversized-link suppression and Escape/focus return in English and Persian, with axe on normal and oversized states. Browser clipboard and printing remain outside the fixture. Run with `npm run test:e2e:dev -- --project=storefront-components StorefrontPresentationSend`. Remaining organism coverage is tracked in [#323](https://github.com/misaf/vendra-design-system/issues/323).
