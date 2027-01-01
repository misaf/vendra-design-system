'use client';

import React from 'react';
import {I18nProvider, Tab, TabList, TabPanel, Tabs as AriaTabs} from 'react-aria-components';
import {cx} from '../../utils/cx.js';
import {usePageLocale} from '../../utils/locale.js';
import {useMergedRef} from '../../utils/refs.js';

import type {AriaWidgetAttributes} from '../../utils/root-attributes.js';

export interface TabItem {
  id: string;
  label: React.ReactNode;
}
export interface TabsProps extends AriaWidgetAttributes<HTMLDivElement> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  items: TabItem[];
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
  /** underline = accent rule under active; pill = segmented petal track */
  variant?: 'underline' | 'pill';
  /** aria-label for the tablist */
  label?: string;
  /** Classes on the tab list itself */
  className?: string;
  /** Wraps the tab list in a div with these classes, e.g. a horizontal scroller on phones */
  listClassName?: string;
  /** Classes on the tabpanel */
  panelClassName?: string;
  /** The selected tab's content, rendered in a tabpanel linked to its tab (aria-controls,
   * aria-labelledby). Without children, Tabs is only the tab list. */
  children?: React.ReactNode;
}

// Tabs on React Aria: one Tab stop on the selected tab; arrow keys (mirrored in RTL, following the
// page's language), Home and End move and select. `children` is the selected tab's content: it
// renders in a tabpanel linked to its tab. Without children the component is just the tab list.
export function Tabs({
  items = [],
  value,
  defaultValue,
  onChange,
  variant = 'underline',
  label,
  className = '',
  listClassName,
  panelClassName,
  children,

  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  'aria-details': details,
  ref,
  ...rest
}: TabsProps) {
  const {locale, ref: localeRef} = usePageLocale();
  const rootRef = useMergedRef(localeRef, ref);
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue ?? items[0]?.id);
  const selected = value ?? uncontrolledValue;
  // A value that matches no tab selects the first, so there is always one Tab stop.
  const selectedKey = items.find(item => item.id === selected)?.id ?? items[0]?.id;
  const list = (
    <TabList
      aria-label={label ?? ariaLabel}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-details={details}
      className={cx('ag-tabs tw:component:flex', variant === 'pill' && 'ag-tabs--pill', className)}
    >
      {items.map(item => (
        <Tab
          key={item.id}
          id={item.id}
          className={({isSelected}) => cx('ag-tab', isSelected && 'ag-tab--active')}
        >
          {item.label}
        </Tab>
      ))}
    </TabList>
  );
  return (
    <I18nProvider locale={locale}>
      <AriaTabs
        {...rest}
        ref={rootRef}
        selectedKey={selectedKey ?? null}
        onSelectionChange={key => {
          const id = String(key);
          if (value === undefined) setUncontrolledValue(id);
          onChange?.(id);
        }}
        className="ag-tabs-root"
      >
        {listClassName ? <div className={listClassName}>{list}</div> : list}
        {/* A new panel per tab: React Aria links a panel to its tab when the panel mounts. Without
            children the panel is empty and not displayed (React Aria sets the selected panel's own
            hidden attribute), so the tab's aria-controls still points at a real element. */}
        {selectedKey != null && (
          <TabPanel
            key={selectedKey}
            id={selectedKey}
            className={panelClassName}
            style={children == null ? {display: 'none'} : undefined}
          >
            {children}
          </TabPanel>
        )}
      </AriaTabs>
    </I18nProvider>
  );
}
