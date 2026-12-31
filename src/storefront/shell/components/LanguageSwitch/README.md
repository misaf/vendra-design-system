# LanguageSwitch

Shell-owned segmented toggle for configured languages in the header and menu. Native
TypeScript props preserve controlled selection and localized labels. Each language is a
React Aria ToggleButton (`aria-pressed`) marked with its own `lang`.

```tsx
<LanguageSwitch
  value={language.value}
  options={language.options}
  label={language.label}
  onChange={onLanguageChange}
/>
```

The shell supplies the store's configured options and navigation callback and only renders
the switch when multiple languages are enabled. The current locale drives document language
and direction. Without explicit options, fixtures use the languages offered by VendraProvider.
Pressing the currently selected language preserves selection and emits no analytics event.
