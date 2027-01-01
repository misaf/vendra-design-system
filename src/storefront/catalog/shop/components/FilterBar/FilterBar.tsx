'use client';

import React from 'react';
import {ActionChip} from '../../../../../design-system/components/Chip/Chip.tsx';
import {Button} from '../../../../../design-system/components/Button/Button.tsx';
import {Icon} from '../../../../../design-system/components/Icon/Icon.tsx';
import {cx} from '../../../../../design-system/utils/cx.js';
import {useClientLayoutEffect} from '../../../../../design-system/utils/effects.js';
import {usePageLocale} from '../../../../../design-system/utils/locale.js';
import {useMessages} from '../../../../../design-system/utils/messages.js';
import {messages} from './messages.ts';
import {useTrack} from '../../../../../design-system/utils/track.js';
import {useMergedRef} from '../../../../../design-system/utils/refs.js';

import type {RootAttributes} from '../../../../../design-system/utils/root-attributes.js';

export interface FilterBarFilter {
  /** Stable key; default the label */
  id?: string;
  /** What the filter shows, e.g. "Anniversary" or "1,000,000 – 3,000,000 Toman" */
  label: string;
  onRemove: () => void;
}
export interface FilterBarProps extends Omit<RootAttributes<HTMLDivElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** The filters that are on; the bar renders nothing when there are none */
  filters: FilterBarFilter[];
  /** Shows "Clear all" after the filters. Move focus somewhere useful, as the bar goes away */
  onClearAll?: () => void;
  /** The group's accessible name. Default from messages ("Active filters") */
  label?: string;
  /** Default from messages ("Clear all") */
  clearAllLabel?: string;
  className?: string;
  style?: React.CSSProperties;
}

// The filters that are on, each a button that removes it ("Remove Anniversary"), then "Clear all".
// `filters` are {id, label, onRemove}. After a removal, focus moves to the filter now in its place
// (or the one before, or "Clear all"); when the last one goes the bar is gone, so the app moves
// focus (e.g. to its result count), as it does for `onClearAll`. Renders nothing with no filters.
// Removing or clearing reports a `filter` event (VendraProvider's onEvent).
export function FilterBar({
  filters,
  onClearAll,
  label,
  clearAllLabel,
  className,
  style,
  ref,
  ...rest
}: FilterBarProps) {
  const {locale, ref: barRef} = usePageLocale();
  const rootRef = useMergedRef(barRef, ref);
  const text = useMessages('FilterBar', messages, {label, clearAll: clearAllLabel}, locale);
  const removedAt = React.useRef<number | null>(null);
  const track = useTrack();
  const count = filters ? filters.length : 0;
  useClientLayoutEffect(() => {
    const index = removedAt.current;
    removedAt.current = null;
    if (index == null || !barRef.current) return;
    const buttons = barRef.current.querySelectorAll<HTMLButtonElement>(
      '.ag-filterbar__remove, .ag-filterbar__clear'
    );
    buttons[Math.min(index, buttons.length - 1)]?.focus();
  }, [count]);
  if (!count) return null;
  return (
    <div
      {...rest}
      ref={rootRef}
      role="group"
      aria-label={text.label}
      className={cx(
        'ag-filterbar tw:component:flex tw:component:flex-wrap tw:component:items-center tw:component:gap-2',
        className
      )}
      style={style}
    >
      {filters.map((filter, index) => (
        <ActionChip
          key={filter.id ?? filter.label}
          className="ag-filterbar__remove tw:group"
          aria-label={text.remove.replace('{label}', filter.label)}
          onPress={() => {
            removedAt.current = index;
            track('filter', {filter_id: filter.id, action: 'remove'});
            filter.onRemove();
          }}
        >
          {filter.label}
          <Icon
            name="x"
            size={14}
            className="ag-filterbar__x tw:component:me-[-6px] tw:component:opacity-70 tw:component:group-data-[hovered]:opacity-100"
          />
        </ActionChip>
      ))}
      {onClearAll && (
        <Button
          variant="ghost"
          size="sm"
          className="ag-filterbar__clear"
          onClick={() => {
            track('filter', {action: 'clear'});
            onClearAll();
          }}
        >
          {text.clearAll}
        </Button>
      )}
    </div>
  );
}
