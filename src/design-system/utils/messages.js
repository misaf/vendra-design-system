import React from 'react';
import {useLocale} from 'react-aria-components';

// The components' built-in wording (accessible names and small labels) lives beside each
// component, in its folder's messages.js ({en, fa}), so a component carries only its own words. A
// component uses its props first, then wording for the full locale, its base language and English. The
// language is React Aria's locale: VendraProvider (or any I18nProvider) sets it, otherwise it is
// the browser's. VendraProvider's `messages` add languages or change wording, keyed by locale
// then component name. {name} is replaced by the component.

// Extra or changed wording from VendraProvider, by language then component.
export const MessagesContext = React.createContext(null);

// The language part of a locale: 'fa-IR' → 'fa'.
export const localeLanguage = locale =>
  String(locale || 'en')
    .split('-')[0]
    .toLowerCase();

const messagesFor = (table, tag) =>
  Object.entries(table || {}).find(([key]) => key.toLowerCase() === tag)?.[1];

// VendraProvider's wording for a tag overrides the built-in wording for that tag.
// Components that follow the page's lang can supply an explicit locale.
export function useMessages(component, messages, props, locale) {
  const current = useLocale().locale;
  const custom = React.useContext(MessagesContext);
  const tag = String(locale || current || 'en').toLowerCase();
  const language = localeLanguage(tag);
  const text = {
    ...messages.en,
    ...messagesFor(custom, 'en')?.[component],
    ...messagesFor(messages, language),
    ...messagesFor(custom, language)?.[component],
    ...messagesFor(messages, tag),
    ...messagesFor(custom, tag)?.[component]
  };
  for (const key in props) if (props[key] !== undefined) text[key] = props[key];
  return text;
}
