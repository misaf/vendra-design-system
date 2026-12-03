import {createContext, useContext} from 'react';
import type {useStorefrontSession} from './useStorefrontSession.js';
import type {StorefrontLocaleSettings} from '../store/locale-settings.js';
import type {VF_SEO} from '../shell/seo.js';

type StorefrontPageProps = Pick<
  ReturnType<typeof useStorefrontSession>,
  'routeInfo' | 'lang' | 'tenant' | 'go' | 'store' | 'bagCount' | 'ready' | 'setLang'
> & {
  localeSettings?: StorefrontLocaleSettings;
  updateHead: (head: Parameters<typeof VF_SEO.headTags>[0]) => void;
};

export const StorefrontPageContext = createContext<StorefrontPageProps | null>(null);

export type StorefrontPreviewProps = Partial<
  Pick<StorefrontPageProps, 'updateHead' | 'localeSettings'>
> & {
  lang?: string;
  tenant?: string | null;
  mobile?: boolean;
};

export function useStorefrontPageProps<Props>(props: Props) {
  return useContext(StorefrontPageContext) ?? props;
}
