import 'server-only';

import {createStorefrontLaravelHttp} from '../../../platform/server/laravel-http';
import {readLaravelCollection} from '../../../platform/server/laravel/collection.mjs';
import {isRecord} from '../../../platform/server/laravel/errors.mjs';
import {publicRecordId} from '../../../platform/server/public-media';
import type {StorefrontLocaleSettings} from '../../store/locale-settings.js';
import {vfLocalize} from '../../store/store-config.js';

type FaqRequest = {apiBase: string; lang: string; settings: StorefrontLocaleSettings};
import type {FaqGroup, FaqResult} from '../content-contract.ts';
import {readInlineContent} from './inline-content.ts';
export type LiveFaq = FaqResult;

function activeInSavedOrder(records: unknown[]) {
  return records
    .flatMap(record => {
      if (!isRecord(record) || record.active !== true) return [];
      const id = publicRecordId(record.id);
      if (!id || typeof record.position !== 'number' || !Number.isInteger(record.position))
        throw new Error('Invalid Laravel FAQ record');
      return [{record, id, position: record.position}];
    })
    .sort((a, b) => a.position - b.position);
}

export async function storefrontFaq(request: FaqRequest): Promise<LiveFaq> {
  const localize = (value: unknown) =>
    isRecord(value) ? vfLocalize(value, request.lang, request.settings) : undefined;
  try {
    const http = createStorefrontLaravelHttp(request);
    const [categories, questions] = await Promise.all([
      readLaravelCollection(http, '/api/content/faq-categories'),
      readLaravelCollection(http, '/api/content/faqs')
    ]);
    const groups = new Map<number, FaqGroup>();
    for (const {record, id} of activeInSavedOrder(categories)) {
      const title = localize(record.name);
      if (typeof title === 'string' && title.trim())
        groups.set(id, {id: 'faq-category-' + id, title: title.trim(), items: []});
    }
    for (const {record, id} of activeInSavedOrder(questions)) {
      const categoryId = isRecord(record.faqCategory) && publicRecordId(record.faqCategory.id);
      const group = categoryId ? groups.get(categoryId) : undefined;
      if (!group) continue;
      const title = localize(record.name);
      const inline = readInlineContent(localize(record.description), true);
      const content = inline
        .map(part => part.text)
        .join('')
        .trim();
      if (typeof title === 'string' && title.trim() && content)
        group.items.push({
          id: 'faq-' + id,
          title: title.trim(),
          content,
          ...(inline.some(part => part.href) ? {inline} : {})
        });
    }
    return {kind: 'found', groups: [...groups.values()].filter(group => group.items.length)};
  } catch {
    return {kind: 'unavailable'};
  }
}
