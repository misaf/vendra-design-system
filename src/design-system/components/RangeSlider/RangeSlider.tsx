'use client';

import React from 'react';
import {
  I18nProvider,
  Slider,
  SliderThumb,
  SliderTrack,
  type SliderProps
} from 'react-aria-components';
import type {AriaWidgetAttributes} from '../../utils/root-attributes.js';
import {useClientLayoutEffect} from '../../utils/effects.js';
import {usePageLocale} from '../../utils/locale.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';
import {useMergedRef} from '../../utils/refs.js';

type RangeValue = [number, number] | number;

export interface RangeSliderProps
  extends
    AriaWidgetAttributes<HTMLDivElement>,
    Pick<SliderProps<RangeValue>, 'value' | 'defaultValue' | 'onChange'> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** true (default) = two handles with value [lo, hi]; false = one handle with a number */
  range?: boolean;
  min?: number;
  max?: number;
  /** Handles are always kept at least one step apart */
  step?: number;
  /** Formats the labels under the track and aria-valuetext, e.g. v => money(v, { lang }) */
  formatValue?: (v: number) => string;
  /** aria-labels for the two handles (range mode), read before the slider's name: "Minimum, Price" */
  labels?: {min: string; max: string};
  /** Names the slider (and so its handle in single mode). Default "Value" · «مقدار», by VendraProvider's language */
  label?: string;
  /** id of a visible label naming the slider, instead of `label` */
  labelledBy?: string;
  showValues?: boolean;
}

// A slider on React Aria: two handles over one track (or one with `range={false}`). Each handle is
// a real range input for keyboards and screen readers (read as formatValue); dragging a handle or
// pressing the track moves the nearest one. The handles stay a step apart; RTL mirrors it, following
// the page's language.
export function RangeSlider({
  range = true,
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue,
  onChange,
  formatValue = number => String(number),
  label,
  labelledBy: labelIds,
  'aria-labelledby': ariaLabelledBy,
  'aria-label': ariaLabel,
  labels,
  showValues = true,
  className = '',
  ref,
  ...rest
}: RangeSliderProps) {
  const {locale, ref: localeRef} = usePageLocale();
  const rootRef = useMergedRef<HTMLDivElement>(localeRef as React.Ref<HTMLDivElement>, ref);
  const labelledBy = labelIds ?? ariaLabelledBy;
  const text = useMessages('RangeSlider', messages, {label, ...labels}, locale);
  const initial: RangeValue = defaultValue ?? (range ? [min, max] : min);
  const [uncontrolledValue, setUncontrolledValue] = React.useState<RangeValue>(initial);
  const current = value ?? uncontrolledValue;
  const sliderValue = range ? current : Number(current);
  const values = Array.isArray(sliderValue) ? sliderValue : [sliderValue];
  const commit = (next: RangeValue) => {
    if (value === undefined) setUncontrolledValue(next);
    onChange?.(next);
  };
  // React Aria reads values with its number formatter; screen readers get formatValue instead.
  const inputs = [React.useRef<HTMLInputElement>(null), React.useRef<HTMLInputElement>(null)];
  useClientLayoutEffect(() => {
    values.forEach((number, index) => {
      const input = inputs[index].current;
      if (!input) return;
      input.setAttribute('aria-valuetext', formatValue(number));
      // React Aria points thumbs at the slider root for external labels, so they read its
      // descendants instead. Keep each thumb's own name, then reference the supplied label IDs.
      if (labelledBy)
        input.setAttribute('aria-labelledby', range ? input.id + ' ' + labelledBy : labelledBy);
    });
  });
  const change = (next: RangeValue) => {
    if (!range) return commit(next);
    if (!Array.isArray(next)) return;
    const [low, high] = values;
    // Only one handle moves at a time; keep it at least one step from the other.
    const moved: [number, number] =
      next[0] !== low
        ? [Math.max(min, Math.min(next[0], high - step)), high]
        : [low, Math.min(max, Math.max(next[1], low + step))];
    if (moved[0] !== low || moved[1] !== high) commit(moved);
  };
  const percent = (number: number) => ((number - min) / (max - min || 1)) * 100;
  const fill: React.CSSProperties = range
    ? {
        insetInlineStart: percent(values[0]) + '%',
        width: percent(values[1]) - percent(values[0]) + '%'
      }
    : {insetInlineStart: 0, width: percent(values[0]) + '%'};
  // React Aria names each handle by its own label followed by the slider's (label or labelledBy).
  const thumbLabels = range ? [text.min, text.max] : [undefined];
  return (
    <I18nProvider locale={locale}>
      <Slider
        {...rest}
        ref={rootRef}
        value={sliderValue}
        minValue={min}
        maxValue={max}
        step={step}
        onChange={change}
        aria-label={labelledBy ? undefined : (ariaLabel ?? text.label)}
        aria-labelledby={labelledBy}
        className={`ag-range tw:component:font-body${range ? '' : ' ag-range--single'}${className ? ` ${className}` : ''}`}
      >
        <div className="ag-range__track tw:component:relative tw:component:h-[44px]">
          <span className="ag-range__fill tw:component:bg-accent" style={fill}></span>
          <SliderTrack className="ag-range__rail tw:component:h-full">
            {values.map((_number, index) => (
              <SliderThumb
                key={index}
                index={index}
                inputRef={inputs[index]}
                aria-label={thumbLabels[index]}
                className="ag-range__thumb tw:component:cursor-grab"
              />
            ))}
          </SliderTrack>
        </div>
        {showValues && (
          <div className="ag-range__vals tw:component:flex tw:component:justify-between tw:component:gap-3 tw:component:text-sm tw:component:text-secondary tw:component:tabular-nums">
            <span>{formatValue(range ? values[0] : min)}</span>
            <span>{formatValue(range ? values[1] : max)}</span>
          </div>
        )}
      </Slider>
    </I18nProvider>
  );
}
