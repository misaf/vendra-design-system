import {
  HOME_SECTIONS,
  type HomeModel,
  type HomeSectionId,
  type HomeSectionSetting
} from './home-contract.ts';
import type {StorefrontLocaleSettings} from '../../store/locale-settings.js';
import {localizedNavigationText} from '../../shell/navigation-settings.ts';

export function defaultHomeSections(): HomeSectionSetting[] {
  return HOME_SECTIONS.map(id => ({id, visible: true}));
}

/** A constrained configuration model; unknown sections and executable markup are never interpreted. */
export function homeSectionSettings(input: unknown): HomeSectionSetting[] {
  if (!Array.isArray(input)) return defaultHomeSections();
  const seen = new Set<HomeSectionId>();
  return input.flatMap(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const {id, visible, heading} = item as Record<string, unknown>;
    if (
      typeof id !== 'string' ||
      !HOME_SECTIONS.includes(id as HomeSectionId) ||
      seen.has(id as HomeSectionId)
    )
      return [];
    const section = id as HomeSectionId;
    seen.add(section);
    if (visible !== undefined && typeof visible !== 'boolean') return [];
    const localized =
      heading && typeof heading === 'object' && !Array.isArray(heading)
        ? (Object.fromEntries(
            Object.entries(heading).filter(
              ([locale, title]) =>
                /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(locale) &&
                typeof title === 'string' &&
                title.trim().length > 0 &&
                title.length <= 120
            )
          ) as Record<string, string>)
        : undefined;
    return [{id: section, visible: visible !== false, heading: localized}];
  });
}

export function visibleHomeSections(model: HomeModel): HomeSectionId[] {
  return homeSectionSettings(model.sections).flatMap(({id, visible}) => {
    if (!visible) return [];
    const result = model[id];
    // The catalog's principal collection provides a meaningful empty/error notice.
    if (id === 'studio' && (result.kind === 'empty' || result.kind === 'failed')) return [id];
    return result.kind === 'ready' && (!Array.isArray(result.value) || result.value.length)
      ? [id]
      : [];
  });
}

export function sectionHeading(
  model: HomeModel,
  id: HomeSectionId,
  lang: string,
  settings: StorefrontLocaleSettings
) {
  return localizedNavigationText(
    homeSectionSettings(model.sections).find(section => section.id === id)?.heading,
    lang,
    settings.defaultLanguage
  );
}
