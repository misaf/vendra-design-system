import React from 'react';
import type {ContentInline} from './content-inline.ts';
export type {ContentInline} from './content-inline.ts';

export function ContentInlineText({parts}: {parts: ContentInline[]}) {
  return (
    <>
      {parts.map((part, index) =>
        part.href ? (
          <a key={index} href={part.href}>
            {part.text}
          </a>
        ) : (
          <React.Fragment key={index}>{part.text}</React.Fragment>
        )
      )}
    </>
  );
}
