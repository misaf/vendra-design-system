import {isRecord} from '../../../platform/server/laravel/errors.mjs';
import type {ContentInline} from '../content-contract.ts';
import {publicContentLink} from '../content-links.ts';

/** Read plain and linked text only. Other rich nodes carry no inline authority. */
export function readInlineContent(node: unknown, preserveBreaks = false): ContentInline[] {
  if (!isRecord(node)) return typeof node === 'string' ? [{text: node}] : [];
  if (node.type === 'text' && typeof node.text === 'string') {
    const link = Array.isArray(node.marks)
      ? node.marks.find(mark => isRecord(mark) && mark.type === 'link')
      : undefined;
    const href =
      isRecord(link) && isRecord(link.attrs) ? publicContentLink(link.attrs.href) : undefined;
    return [{text: node.text, ...(href ? {href} : {})}];
  }
  if (node.type === 'hardBreak') return [{text: preserveBreaks ? '\n' : ' '}];
  if (!Array.isArray(node.content)) return [];
  const groups = node.content
    .map(child => readInlineContent(child, preserveBreaks))
    .filter(parts => parts.length);
  const separator =
    preserveBreaks && node.type !== 'paragraph' && node.type !== 'heading'
      ? '\n'
      : node.type === 'blockquote' || node.type === 'listItem'
        ? ' '
        : '';
  return groups.flatMap((parts, index) =>
    index && separator ? [{text: separator}, ...parts] : parts
  );
}
