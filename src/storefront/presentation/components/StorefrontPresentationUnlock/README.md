# StorefrontPresentationUnlock

Storefront organism for the presentation PIN-unlock dialog. Receives the open state, localized labels and unlock/close callbacks from the View.

Owns the four-digit input and wrong-PIN feedback for each open dialog. Presentation logic retains PIN storage, comparison and settings access. Shared CodeInput retains digit normalization and completion behavior.

Preserve classes, dialog width, input ID, field labels, four-digit length, Web OTP disablement and callback wiring. Verify partial/localized-digit entry, wrong-PIN errors and recovery, correct completion, cancel/reset/focus return, repeated locking, unchanged device preferences, bilingual accessibility and responsive/touch rendering.
