import 'server-only';

import {createStorefrontLaravelHttp, laravelDeadline} from '../../../platform/server/laravel-http';
import {readLaravelCollection} from '../../../platform/server/laravel/collection.mjs';
import {isRecord} from '../../../platform/server/laravel/errors.mjs';
import {vfLiveRouteSegment} from '../../shell/routing.js';
import type {StorefrontLocaleSettings} from '../../store/locale-settings.js';
import {vfLocalize} from '../../store/store-config.js';

const postsPath = '/api/content/blog-posts';
const multimediaPath = '/api/content/multimedia/';

type JournalRequest = {apiBase: string; lang: string; settings: StorefrontLocaleSettings};
type Photo = {src: string; alt: string};
type Block =
  | {paragraph: true; value: string}
  | {heading: true; value: string}
  | {quote: true; value: string}
  | {tips: true; value: string[]; ordered: boolean}
  | {image: true; photo: Photo; caption?: string};

export type JournalStory = {
  slug: string;
  slugs: Record<string, string>;
  title: string;
  excerpt: string;
  image?: Photo;
  category?: {id: string; label: string};
};

export type JournalArticle = JournalStory & {blocks: Block[]};

function string(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function localized(value: unknown, {lang, settings}: JournalRequest) {
  return isRecord(value) ? vfLocalize(value, lang, settings) : undefined;
}

function photo(value: unknown, alt: string, apiBase: string): Photo | undefined {
  const src = string(value);
  if (!src) return undefined;
  try {
    const url = new URL(src, apiBase.replace(/\/?$/, '/'));
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) {
      return {src: url.href, alt};
    }
  } catch {
    // Older entries may have an embedded image without a public URL.
  }
}

function children(node: Record<string, unknown>) {
  return Array.isArray(node.content) ? node.content : [];
}

function textContent(node: unknown): string {
  if (!isRecord(node)) return '';
  if (node.type === 'text') return typeof node.text === 'string' ? node.text : '';
  if (node.type === 'hardBreak') return ' ';
  const separator = ['blockquote', 'listItem'].includes(String(node.type)) ? ' ' : '';
  return children(node).map(textContent).join(separator);
}

function blocksFromNode(node: unknown, apiBase: string): Block[] {
  if (!isRecord(node)) return [];
  switch (node.type) {
    case 'doc':
      return children(node).flatMap(child => blocksFromNode(child, apiBase));
    case 'image': {
      const attrs = isRecord(node.attrs) ? node.attrs : {};
      const image = photo(attrs.src, string(attrs.alt), apiBase);
      return image ? [{image: true, photo: image, caption: string(attrs.title)}] : [];
    }
    case 'bulletList':
    case 'orderedList': {
      const value = children(node)
        .map(item => textContent(item).trim())
        .filter(Boolean);
      return value.length ? [{tips: true, value, ordered: node.type === 'orderedList'}] : [];
    }
    case 'paragraph':
    case 'heading':
    case 'blockquote': {
      const value = textContent(node).trim();
      if (!value) return [];
      if (node.type === 'heading') return [{heading: true, value}];
      if (node.type === 'blockquote') return [{quote: true, value}];
      return [{paragraph: true, value}];
    }
    default:
      return [];
  }
}

type ArticleWithMedia = Omit<JournalArticle, 'image'> & {multimedia: unknown[]};

function articleFromApi(record: unknown, request: JournalRequest): ArticleWithMedia | undefined {
  if (!isRecord(record) || typeof record.active !== 'boolean' || !isRecord(record.slug))
    throw new Error('Invalid Laravel blog post');
  if (!record.active) return undefined;

  const translations = record.slug;
  const slugs = Object.fromEntries(
    request.settings.languages.flatMap(lang => {
      const slug = string(translations[lang] ?? translations[lang.split('-')[0]]);
      return vfLiveRouteSegment(slug) ? [[lang, slug]] : [];
    })
  );
  const slug = slugs[request.lang];
  if (!slug) return undefined;

  const title = string(localized(record.name, request)) || slug;
  const content = localized(record.description, request);
  const blocks: Block[] =
    typeof content === 'string'
      ? content
          .split(/\n\s*\n/)
          .map(string)
          .filter(Boolean)
          .map(value => ({paragraph: true, value}))
      : blocksFromNode(content, request.apiBase);
  const firstText = blocks.find(block => 'paragraph' in block || 'quote' in block);
  const intro = firstText?.value ?? '';
  const excerpt = intro.length > 180 ? intro.slice(0, 179).trimEnd() + '…' : intro;

  const reference = isRecord(record.blogPostCategory) ? record.blogPostCategory : {};
  const categoryLabel = string(reference.label);
  const category =
    categoryLabel && typeof reference.id === 'number'
      ? {id: String(reference.id), label: categoryLabel}
      : undefined;

  const multimedia = Array.isArray(record.multimedia) ? record.multimedia : [];
  return {slug, slugs, title, excerpt, category, blocks, multimedia};
}

async function readArticles(request: JournalRequest, slug?: string): Promise<JournalArticle[]> {
  const http = createStorefrontLaravelHttp(request);
  const records = await readLaravelCollection(http, postsPath, slug === undefined ? {} : {slug});
  const articles = records.flatMap(record => {
    const article = articleFromApi(record, request);
    return article && (slug === undefined || article.slug === slug) ? [article] : [];
  });

  const mediaRequests = new Map<number, Promise<unknown>>();
  const signal = laravelDeadline();
  function readMedia(reference: unknown) {
    if (typeof reference !== 'string') return reference;
    const match = /\/api\/content\/multimedia\/(\d+)$/.exec(reference);
    const id = match ? Number(match[1]) : 0;
    if (!Number.isSafeInteger(id) || id < 1 || signal.aborted) return undefined;
    if (!mediaRequests.has(id)) {
      // The reference provides an ID. Only the configured Laravel tenant supplies its URL.
      const pending = http
        .request(multimediaPath + id, {signal})
        .then(media => (isRecord(media) && media.id === id ? media : undefined))
        .catch(() => undefined);
      mediaRequests.set(id, pending);
    }
    return mediaRequests.get(id);
  }

  const result: JournalArticle[] = [];
  const batchSize = 10;
  for (let start = 0; start < articles.length; start += batchSize) {
    const batch = articles.slice(start, start + batchSize);
    const withCovers = await Promise.all(
      batch.map(async ({multimedia, ...article}) => ({
        ...article,
        image: await firstImage(multimedia, request, readMedia)
      }))
    );
    result.push(...withCovers);
  }
  return result;
}

async function firstImage(
  references: unknown[],
  request: JournalRequest,
  readMedia: (reference: unknown) => unknown
) {
  for (const reference of references) {
    const media = await readMedia(reference);
    if (
      !isRecord(media) ||
      typeof media.mimeType !== 'string' ||
      !media.mimeType.startsWith('image/')
    )
      continue;
    const image = photo(media.url, string(localized(media.alt, request)), request.apiBase);
    if (image) return image;
  }
}

export async function storefrontJournal(request: JournalRequest) {
  try {
    const articles = await readArticles(request);
    return {
      kind: 'found',
      stories: articles.map(({slug, title, excerpt, image, category}) => ({
        slug,
        title,
        excerpt,
        image,
        category
      }))
    } as const;
  } catch {
    return {kind: 'unavailable'} as const;
  }
}

export async function storefrontArticle(request: JournalRequest, slug: string) {
  if (!vfLiveRouteSegment(slug)) return {kind: 'missing'} as const;
  try {
    const articles = await readArticles(request, slug);
    if (!articles.length) return {kind: 'missing'} as const;
    if (articles.length === 1) return {kind: 'found', article: articles[0]} as const;
  } catch {
    return {kind: 'unavailable'} as const;
  }
  return {kind: 'unavailable'} as const;
}
