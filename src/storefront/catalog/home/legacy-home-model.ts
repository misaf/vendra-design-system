import {sampleHomeModel} from './sample-home-model.ts';
import {defaultHomeSections} from './home-settings.ts';
import type {HomeModel} from './home-contract.ts';
import type {StorefrontLocaleSettings} from '../../store/locale-settings.js';

/** Standalone previews precede route-provided models. A missing live model fails closed. */
export function legacyHomeModel(
  live: boolean | undefined,
  lang: string,
  settings: StorefrontLocaleSettings
): HomeModel {
  if (!live) return sampleHomeModel(lang, settings);
  const failed = {kind: 'failed', reason: 'unavailable'} as const;
  return {
    sections: defaultHomeSections(),
    categories: failed,
    featured: failed,
    studio: failed,
    occasions: {kind: 'unsupported'},
    weddings: {kind: 'unsupported'},
    journal: {kind: 'unsupported'},
    newsletter: {kind: 'disabled'},
    featuredKind: 'featured',
    studioKind: 'catalog',
    journalKind: 'journal',
    saved: 'unsupported'
  };
}
