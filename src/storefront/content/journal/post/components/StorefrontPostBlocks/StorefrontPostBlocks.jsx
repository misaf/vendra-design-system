import React from 'react';
import {Picture} from '../../../../../../design-system/components/Picture/Picture.tsx';
import {ContentInlineText} from '../../../../components/ContentInlineText';

export function StorefrontPostBlocks({blocks}) {
  return (
    <>
      {blocks.map((b, $index) => {
        const text = b?.inline?.length ? <ContentInlineText parts={b.inline} /> : b?.value;
        const List = b?.ordered ? 'ol' : 'ul';
        return (
          <React.Fragment key={$index}>
            {b?.paragraph ? (
              <>
                <p>
                  <>{text}</>
                </p>
              </>
            ) : null}
            {b?.heading ? (
              <>
                <h2>
                  <>{text}</>
                </h2>
              </>
            ) : null}
            {b?.quote ? (
              <>
                <blockquote>
                  <>{text}</>
                </blockquote>
              </>
            ) : null}
            {b?.image ? (
              <>
                <figure>
                  <Picture
                    image={b?.photo}
                    alt={b?.photo?.alt ?? b?.caption}
                    sizes="(max-width: 760px) 100vw, 720px"
                    className="tw:w-full tw:h-auto tw:rounded-md"
                  />
                  {b?.caption ? (
                    <figcaption className="tw:text-sm tw:text-quiet">{b.caption}</figcaption>
                  ) : null}
                </figure>
              </>
            ) : null}
            {b?.tips ? (
              <>
                <div className="tw:bg-sunken tw:p-5 tw:rounded-md">
                  <List className={b.ordered ? 'tw:list-decimal tw:ps-5' : undefined}>
                    {b.tipsItems.map((tip, $index) => (
                      <React.Fragment key={$index}>
                        <li>
                          <>{tip}</>
                        </li>
                      </React.Fragment>
                    ))}
                  </List>
                </div>
              </>
            ) : null}
          </React.Fragment>
        );
      })}
    </>
  );
}
