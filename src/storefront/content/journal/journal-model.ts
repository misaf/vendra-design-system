import {vfRouteUrl} from '../../shell/routing.js';
import {vfLocale} from '../../store/store-config.js';
import {publicJournalCopy} from './copy.js';
import type {StorefrontLocaleSettings} from '../../store/locale-settings.js';
import type {
  ArticleContent,
  JournalArticle,
  JournalCard,
  JournalListing,
  JournalStory
} from '../content-contract.ts';

export function journalDate(
  iso: string | undefined,
  lang: string,
  settings?: StorefrontLocaleSettings
) {
  if (!iso || !Number.isFinite(Date.parse(iso))) return undefined;
  const locale = vfLocale(lang, settings);
  return new Intl.DateTimeFormat(locale.tag, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    calendar: locale.calendar,
    numberingSystem: locale.digits,
    timeZone: 'UTC'
  }).format(new Date(iso));
}

export function journalMetadata(
  story: JournalStory,
  lang: string,
  settings?: StorefrontLocaleSettings
) {
  return [story.category?.label, journalDate(story.createdAt, lang, settings)]
    .filter(Boolean)
    .join(' · ');
}

export function publicJournalCard(
  story: JournalStory,
  lang: string,
  settings?: StorefrontLocaleSettings
): JournalCard {
  return {
    ...story,
    href: vfRouteUrl({view: 'post', lang, post: story.slug, live: true}),
    meta: journalMetadata(story, lang, settings),
    searchText: [story.title, story.excerpt].join(' ')
  };
}

export function publicJournal(
  stories: JournalStory[],
  all: string,
  lang: string,
  settings?: StorefrontLocaleSettings
): JournalListing {
  const categories = [
    ...new Map(
      stories.flatMap(({category}) => (category ? [[category.id, category] as const] : []))
    ).values()
  ];
  const {hA, hB, eb} = publicJournalCopy({lang, localeSettings: settings});
  return {
    heading: {hA, hB, eb},
    categories: categories.length ? [{id: 'all', label: all}, ...categories] : [],
    stories: stories.map(story => publicJournalCard(story, lang, settings))
  };
}

export function publicArticle(
  article: JournalArticle,
  lang: string,
  settings?: StorefrontLocaleSettings
): ArticleContent {
  return {
    story: publicJournalCard(article, lang, settings),
    slugs: article.slugs,
    cover: article.image,
    blocks: article.blocks,
    related: [],
    products: []
  };
}
