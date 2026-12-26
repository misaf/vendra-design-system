import 'server-only';

import {createStorefrontLaravelHttp, laravelDeadline} from '../../../platform/server/laravel-http';
import {readLaravelPages} from '../../../platform/server/laravel/collection.mjs';
import {isRecord} from '../../../platform/server/laravel/errors.mjs';
import {
  publicMediaId,
  publicMediaPhoto,
  publicRecordId,
  publicStorageUrl
} from '../../../platform/server/public-media';
import {vfLiveRouteSegment} from '../../shell/routing.js';
import type {StorefrontLocaleSettings} from '../../store/locale-settings.js';
import {vfLocalize} from '../../store/store-config.js';

const postsPath = '/api/content/blog-posts';
const multimediaPath = '/api/content/multimedia/';

type JournalRequest = {apiBase: string; lang: string; settings: StorefrontLocaleSettings};
type Photo = NonNullable<ReturnType<typeof publicMediaPhoto>>;
type Block =
  | {paragraph: true; value: string}
  | {heading: true; value: string}
  | {quote: true; value: string}
  | {tips: true; value: string[]; ordered: boolean}
  | {image: true; photo: Photo; caption?: string};

export type JournalStory = {
  slug: string;
  title: string;
  excerpt: string;
  image?: Photo;
  category?: {id: string; label: string};
  createdAt?: string;
};

export type JournalArticle = JournalStory & {slugs: Record<string, string>; blocks: Block[]};

function string(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function localized(value: unknown, {lang, settings}: JournalRequest) {
  return isRecord(value) ? vfLocalize(value, lang, settings) : undefined;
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

function blocksFromNode(node: unknown, inlineImage: (src: string) => Photo | null): Block[] {
  if (!isRecord(node)) return [];
  switch (node.type) {
    case 'doc':
      return children(node).flatMap(child => blocksFromNode(child, inlineImage));
    case 'image': {
      const attrs = isRecord(node.attrs) ? node.attrs : {};
      const image = inlineImage(string(attrs.src));
      return image
        ? [
            {
              image: true,
              photo: {...image, alt: string(attrs.alt) || image.alt},
              caption: string(attrs.title)
            }
          ]
        : [];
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

type ArticleWithMedia = Omit<JournalArticle, 'image' | 'blocks'> & {
  id?: number;
  content: unknown;
  multimedia: unknown[];
};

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
  const blocks = articleBlocks(content, () => null);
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
  return {
    id: publicRecordId(record.id),
    slug,
    slugs,
    title,
    excerpt,
    category,
    createdAt:
      typeof record.createdAt === 'string' && Number.isFinite(Date.parse(record.createdAt))
        ? record.createdAt
        : undefined,
    content,
    multimedia
  };
}

function articleBlocks(content: unknown, inlineImage: (src: string) => Photo | null): Block[] {
  return typeof content === 'string'
    ? content
        .split(/\n\s*\n/)
        .map(string)
        .filter(Boolean)
        .map(value => ({paragraph: true, value}))
    : blocksFromNode(content, inlineImage);
}

async function readArticles(
  request: JournalRequest,
  {slug, limit}: {slug?: string; limit?: number} = {}
): Promise<JournalArticle[]> {
  const http = createStorefrontLaravelHttp(request);
  const query: Record<string, string> = {active: '1'};
  if (slug !== undefined) query.slug = slug;
  if (limit !== undefined) query.itemsPerPage = String(limit);
  const articles: ArticleWithMedia[] = [];
  for await (const page of readLaravelPages(http, postsPath, query, {preserveQuery: true})) {
    const records = page.member ?? page['hydra:member'];
    if (!Array.isArray(records)) throw new Error('Invalid Laravel collection');
    for (const record of records) {
      const article = articleFromApi(record, request);
      if (article && (slug === undefined || article.slug === slug)) articles.push(article);
      if (articles.length === limit) break;
    }
    if (articles.length === limit) break;
  }

  const mediaRequests = new Map<number, Promise<unknown>>();
  const signal = laravelDeadline();
  function readMedia(reference: unknown) {
    if (typeof reference !== 'string') return reference;
    const id = publicMediaId(reference);
    if (!id || signal.aborted) return undefined;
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
      batch.map(async ({id, multimedia, content, ...article}) => {
        let image: Photo | undefined;
        const byId = new Map<number, Photo>();
        const byPath = new Map<string, Photo>();
        for (const reference of multimedia) {
          const media = await readMedia(reference);
          if (!isRecord(media)) continue;
          const photo = publicMediaPhoto('article', id, media, {
            apiBase: request.apiBase,
            alt: string(localized(media.alt, request))
          });
          if (!photo) continue;
          image ??= photo;
          if (slug === undefined) break;
          const mediaId = publicMediaId(media);
          if (mediaId) byId.set(mediaId, photo);
          const storage = publicStorageUrl(request.apiBase, media.url);
          if (storage) byPath.set(storage.pathname, photo);
        }
        const blocks = articleBlocks(content, src => {
          const mediaId = publicMediaId(src);
          if (mediaId) return byId.get(mediaId) ?? null;
          const storage = publicStorageUrl(request.apiBase, src);
          return storage ? (byPath.get(storage.pathname) ?? null) : null;
        });
        return {...article, image, blocks};
      })
    );
    result.push(...withCovers);
  }
  return result;
}

export async function storefrontJournal(request: JournalRequest, limit?: number) {
  try {
    const articles = await readArticles(request, {limit});
    return {
      kind: 'found',
      stories: articles.map(({slug, title, excerpt, image, category, createdAt}) => ({
        slug,
        title,
        excerpt,
        image,
        category,
        ...(createdAt ? {createdAt} : {})
      }))
    } as const;
  } catch {
    return {kind: 'unavailable'} as const;
  }
}

export async function storefrontArticle(request: JournalRequest, slug: string) {
  if (!vfLiveRouteSegment(slug)) return {kind: 'missing'} as const;
  try {
    const articles = await readArticles(request, {slug});
    if (!articles.length) return {kind: 'missing'} as const;
    if (articles.length === 1) return {kind: 'found', article: articles[0]} as const;
  } catch {
    return {kind: 'unavailable'} as const;
  }
  return {kind: 'unavailable'} as const;
}
