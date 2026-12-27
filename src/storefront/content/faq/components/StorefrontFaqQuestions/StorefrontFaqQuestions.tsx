import React from 'react';
import type {ReactNode} from 'react';
import {Accordion} from '../../../../../design-system/components/Accordion/Accordion.jsx';
import type {AccordionItem} from '../../../../../design-system/components/Accordion/Accordion.js';
import {ContentInlineText, type ContentInline} from '../../../components/ContentInlineText';

type QuestionGroup = {
  id: string;
  title: ReactNode;
  open?: string;
  items: (AccordionItem & {inline?: ContentInline[]})[];
};

export function StorefrontFaqQuestions({
  groups,
  preserveLineBreaks = false
}: {
  groups: QuestionGroup[];
  preserveLineBreaks?: boolean;
}) {
  return (
    <>
      {groups.map((group, $index) => (
        <React.Fragment key={$index}>
          <section
            className="vf-info-section tw:flex tw:flex-col tw:gap-4 tw:[scroll-margin-top:96px]"
            aria-labelledby={group?.id}
          >
            <h2 id={group?.id}>
              <>{group?.title}</>
            </h2>
            <Accordion
              items={
                preserveLineBreaks
                  ? group.items.map(item => ({
                      ...item,
                      content: (
                        <div className="tw:whitespace-pre-line">
                          {item.inline ? <ContentInlineText parts={item.inline} /> : item.content}
                        </div>
                      )
                    }))
                  : group.items
              }
              defaultValue={group.open}
              headingLevel={3}
            />
          </section>
        </React.Fragment>
      ))}
    </>
  );
}
