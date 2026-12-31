'use client';

import React from 'react';
import {cx} from '../../../../design-system/utils/cx.js';
import {ToggleButton} from '../../../../design-system/utils/toggle-button.ts';
import {useMessages} from '../../../../design-system/utils/messages.js';
import {useLocales} from '../../../../design-system/utils/locale.js';
import {useTrack} from '../../../../design-system/utils/track.js';
import type {RootAttributes} from '../../../../design-system/utils/root-attributes.js';
import {messages} from './messages.ts';

export interface LanguageOption {
  id: string;
  label: string;
}

export interface LanguageSwitchProps extends Omit<
  RootAttributes<HTMLDivElement>,
  'onChange' | 'children'
> {
  ref?: React.Ref<HTMLDivElement>;
  value?: string;
  onChange?: (id: string) => void;
  /** Defaults to the languages offered by VendraProvider. */
  options?: LanguageOption[];
  /** Localized group name. */
  label?: string;
}

const groupClasses =
  'ag-lang tw:component:inline-flex tw:component:border-hair tw:component:border-solid tw:component:border-[color:var(--border-default)] tw:component:rounded-control tw:component:p-[3px] tw:component:gap-[2px]';
const buttonClasses =
  'tw:component:border-0 tw:component:border-none tw:component:border-current tw:component:h-[30px] tw:component:min-w-[40px] tw:component:px-2 tw:component:rounded-control tw:component:text-sm tw:component:cursor-pointer tw:component:font-body tw:component:focus-visible:[outline:var(--focus-width)_solid_var(--focus-ring)] tw:component:focus-visible:[outline-offset:var(--focus-offset)] tw:component:[@media(any-pointer:coarse)]:min-w-tap tw:component:[@media(any-pointer:coarse)]:min-h-tap tw:component:[[data-density=tv]_&]:h-control-xs tw:component:[[data-density=tv]_&]:min-w-control-xs';
const selectedClasses =
  'tw:component:bg-surface-strong tw:component:text-on-strong tw:component:forced-colors:[forced-color-adjust:none] tw:component:forced-colors:bg-[Highlight] tw:component:forced-colors:text-[HighlightText]';
const unselectedClasses = 'tw:component:bg-transparent tw:component:text-quiet';

// The shell controls the offered languages and navigation. Each option retains React Aria's
// pressed semantics and reports the existing analytics event only on a change of language.
export function LanguageSwitch({
  value = 'en',
  onChange,
  label,
  options,
  className,
  ref,
  ...rest
}: LanguageSwitchProps) {
  const locales = useLocales();
  const choices = options || Object.values(locales).map(o => ({id: o.code, label: o.label}));
  const text = useMessages('LanguageSwitch', messages, {label});
  const track = useTrack();
  return (
    <div
      {...rest}
      ref={ref}
      className={cx(groupClasses, className)}
      role="group"
      aria-label={text.label}
    >
      {choices.map(o => (
        <ToggleButton
          key={o.id}
          lang={o.id}
          isSelected={value === o.id}
          className={cx(buttonClasses, value === o.id ? selectedClasses : unselectedClasses)}
          onChange={() => {
            if (value !== o.id) track('language_switch', {to: o.id});
            onChange?.(o.id);
          }}
        >
          {o.label}
        </ToggleButton>
      ))}
    </div>
  );
}
