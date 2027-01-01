'use client';

import React from 'react';
import type {RootAttributes} from '../../utils/root-attributes.js';
import {Button, Disclosure, DisclosureGroup, DisclosurePanel, Heading} from 'react-aria-components';
import {Icon} from '../Icon/Icon.tsx';
import {cx} from '../../utils/cx.js';

const toList = (value?: string | string[] | null): string[] =>
  value == null ? [] : Array.isArray(value) ? value : [value];

export interface AccordionItem {
  id: string;
  title: React.ReactNode;
  /** Plain strings keep line breaks (pre-line) */ content: React.ReactNode;
}
export interface AccordionProps extends Omit<
  RootAttributes<HTMLDivElement>,
  'defaultValue' | 'onChange' | 'children'
> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  items: AccordionItem[];
  /** Controlled: the open item's id, or ids with allowMultiple */
  value?: string | string[] | null;
  defaultValue?: string | string[];
  /** The open ids after a change */
  onChange?: (openIds: string[]) => void;
  allowMultiple?: boolean;
  /** Heading level wrapping each button. Default 3 */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

// Disclosure panels under real headings, on React Aria's DisclosureGroup. Controlled with `value`
// (the open ids), uncontrolled with `defaultValue`; onChange(ids) gets the open ids. `allowMultiple`
// keeps other panels open.
// Each button has aria-expanded and controls its panel, a region named by the button.
export function Accordion({
  items = [],
  value,
  defaultValue,
  onChange,
  allowMultiple,
  headingLevel = 3,
  className,
  ref,
  ...rest
}: AccordionProps) {
  return (
    <DisclosureGroup
      ref={ref}
      render={props => <div {...rest} {...props} />}
      expandedKeys={value === undefined ? undefined : toList(value)}
      defaultExpandedKeys={toList(defaultValue)}
      onExpandedChange={keys => onChange?.([...keys].map(String))}
      allowsMultipleExpanded={!!allowMultiple}
      className={cx('ag-acc', className)}
    >
      {items.map(item => (
        <Disclosure
          key={item.id}
          id={item.id}
          className={({isExpanded}) => cx('ag-acc__item', isExpanded && 'ag-acc__item--open')}
        >
          <Heading level={headingLevel} className="ag-acc__h">
            <Button slot="trigger" className="ag-acc__btn tw:component:flex">
              <span>{item.title}</span>
              <Icon name="chevron-down" size={18} className="ag-acc__chev" />
            </Button>
          </Heading>
          <DisclosurePanel role="region" className="ag-acc__panel">
            <div className="ag-acc__clip">
              <div className="ag-acc__content">{item.content}</div>
            </div>
          </DisclosurePanel>
        </Disclosure>
      ))}
    </DisclosureGroup>
  );
}
