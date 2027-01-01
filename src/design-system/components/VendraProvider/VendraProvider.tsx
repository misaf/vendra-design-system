'use client';

import React from 'react';
import {I18nProvider, RouterProvider} from 'react-aria-components';
import {LocalesContext} from '../../utils/locale.js';
import {MessagesContext} from '../../utils/messages.js';
import {AnalyticsContext} from '../../utils/track.js';
import {DensityContext} from '../../utils/density.js';
import type {AnalyticsEvent} from '../../utils/analytics.js';
import type {Density} from '../../utils/density.js';
import type {Locales} from '../../utils/locales.js';
import type {Messages} from '../../utils/messages.js';

export interface VendraProviderProps {
  /** BCP 47 locale, e.g. "en-US" or "fa-IR". Its language picks the built-in wording; React Aria
   * uses the whole locale for number/date formats and keyboard direction. Defaults to the browser's, or the outer VendraProvider's. */
  locale?: string;
  /** The languages offered (default LOCALES: English and Persian), by code: each one's tag, direction, digits, calendar, font and switch label. Add a language as {...LOCALES, ar: {...}} together with its wording in `messages`. A nested VendraProvider without it keeps the outer one. */
  locales?: Locales;
  /** Extra or changed wording, by locale then component. Each label checks the exact tag, base language and English. */
  messages?: Messages;
  /** The app router's navigation (e.g. Next.js `router.push`): links in the components (Button href, NavLink, ProductCard, BottomTabBar, …) then navigate client-side instead of reloading. */
  navigate?: (path: string, routerOptions?: unknown) => void;
  /** Turns a route into the href written on the link, e.g. adding a base path. */
  useHref?: (href: string) => string;
  /** Receives the analytics events the components report (FilterBar filter, PaymentStatus
   * payment_result, sign-in ResendCode code_resent, LanguageSwitch language_switch), already reduced to
   * their own parameters by `analytics.event`. Send them on to your backend after consent. A nested
   * VendraProvider without it keeps the outer one. */
  onEvent?: (event: AnalyticsEvent) => void;
  /** The density for overlays (Dialog, Lightbox, Select and DatePicker popovers), which open at the end of <body>, outside the page's `data-density` container. Set the same value as `data-density` on that container. A nested VendraProvider without it keeps the outer one. */
  density?: Density;
  children?: React.ReactNode;
}
// Sets up every component below it: the language (React Aria's locale for number and date formats
// and keyboard direction, plus the components' built-in wording), and the app's router.
// `locales` sets the languages offered (utils/locales.js LOCALES, English and Persian, by default):
// their direction, digits, calendar and switch labels. `messages` adds a language or changes wording, by language then component:
// {fa: {Dialog: {close: 'بستن پنجره'}}}; a component's own props still win. `navigate` (the app
// router's push, e.g. Next.js's router.push) makes links (Button href, NavLink, ProductCard, ...)
// navigate client-side; `useHref` turns a route into a real href (e.g. adding a base path). A
// `onEvent(event)` receives the
// analytics events the components report (FilterBar, PaymentStatus, sign-in ResendCode, LanguageSwitch), in
// the shape of `analytics.event`; the app adds its own and sends them on after consent. `density`
// ('compact', 'comfortable' or 'tv') reaches the overlays, which open outside the page's flow; set
// the same value as `data-density` on the container it applies to. Put one around the app; a
// nested one changes only the props it is given and keeps the outer ones.
export function VendraProvider({
  locale,
  locales,
  messages,
  navigate,
  useHref,
  onEvent,
  density,
  children
}: VendraProviderProps) {
  let content = children;
  if (density)
    content = <DensityContext.Provider value={density}>{content}</DensityContext.Provider>;
  if (onEvent)
    content = <AnalyticsContext.Provider value={onEvent}>{content}</AnalyticsContext.Provider>;
  if (locales)
    content = <LocalesContext.Provider value={locales}>{content}</LocalesContext.Provider>;
  if (messages)
    content = <MessagesContext.Provider value={messages}>{content}</MessagesContext.Provider>;
  if (locale) content = <I18nProvider locale={locale}>{content}</I18nProvider>;
  if (navigate)
    content = (
      <RouterProvider navigate={navigate} useHref={useHref}>
        {content}
      </RouterProvider>
    );
  return content;
}
