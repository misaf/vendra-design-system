// Shown when a page's code fails to load (a dropped connection, or a deploy that replaced the files
// while the tab was open): an alert with a reload instead of a blank screen.
import React from 'react';
import {Alert} from '../../../design-system/components/Alert/Alert.jsx';
import {Button} from '../../../design-system/components/Button/Button.jsx';
import {vfRuntime} from '../../../platform/browser/runtime.js';
import {vfReadRoute} from '../routing.js';
import {VF_STORE, vfDefaultLanguage, vfLocale, vfLocalize} from '../../store/store-config.js';

const COPY = {
  en: {
    title: 'This page didn’t load.',
    body: 'Check your connection and reload.',
    reload: 'Reload'
  },
  fa: {
    title: 'این صفحه بارگذاری نشد.',
    body: 'اتصال اینترنت را بررسی کنید و دوباره بارگذاری کنید.',
    reload: 'بارگذاری دوباره'
  }
};

/** @param {{localeSettings?: import('../../store/locale-settings.js').StorefrontLocaleSettings}} [props] */
export function PageError({localeSettings} = {}) {
  const locale = vfLocale(
    vfReadRoute(undefined, localeSettings).lang || vfDefaultLanguage(localeSettings),
    localeSettings
  );
  const lang = locale.code;
  const copy = vfLocalize(COPY, lang, localeSettings);
  React.useEffect(() => {
    vfRuntime.restoreSession?.();
    vfRuntime.rendered = 'hydrated';
    document.title = copy.title + ' · ' + vfLocalize(VF_STORE.brand, lang, localeSettings);
    document.documentElement.lang = lang;
    document.documentElement.dir = locale.dir;
  }, [lang, copy, locale.dir, localeSettings]);
  return (
    <main
      id="main"
      lang={lang}
      dir={locale.dir}
      style={{maxWidth: 560, margin: '48px auto', padding: '0 16px'}}
    >
      <Alert
        tone="danger"
        title={copy.title}
        action={
          <Button size="sm" variant="secondary" onClick={() => location.reload()}>
            {copy.reload}
          </Button>
        }
      >
        {copy.body}
      </Alert>
    </main>
  );
}

// Catches a page that failed to load below it and shows PageError, until `view` changes (it isn't
// keyed by view: a remounted Suspense boundary would blank the screen on every navigation).
export class PageBoundary extends React.Component {
  state = {failed: false, view: this.props.view};
  static getDerivedStateFromError() {
    return {failed: true};
  }
  static getDerivedStateFromProps(props, state) {
    return props.view === state.view ? null : {failed: false, view: props.view};
  }
  componentDidCatch(error) {
    console.error(error);
  }
  render() {
    return this.state.failed ? (
      <PageError localeSettings={this.props.localeSettings} />
    ) : (
      this.props.children
    );
  }
}
