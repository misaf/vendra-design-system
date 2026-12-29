'use client';

import React from 'react';
import {Radio as AriaRadio, type RadioProps as AriaRadioProps} from 'react-aria-components';
import {checkRoot, checkBox} from '../Checkbox/check-styles.ts';

import type {AriaWidgetAttributes} from '../../utils/root-attributes.js';

export interface RadioProps
  extends AriaWidgetAttributes<HTMLLabelElement>, Pick<AriaRadioProps, 'value'> {
  /** The native radio input. */
  ref?: React.Ref<HTMLInputElement>;
  label?: React.ReactNode;
  /** Secondary muted line under the label, exposed as the accessible description (not part of the name) */
  description?: React.ReactNode;
  disabled?: boolean;
}

// One radio (React Aria) inside a RadioGroup, which holds the value and the keyboard. The label
// alone names the radio; the description is read after it, so it never becomes part of the name.
export function Radio({
  label,
  description,
  value,
  disabled,
  className,
  style,
  ref,
  onClick,
  ...rest
}: RadioProps) {
  const radioId = React.useId();
  const labelId = radioId + '-label';
  const descriptionId = radioId + '-desc';
  const namedByLabel = description && label && !rest['aria-label'] && !rest['aria-labelledby'];
  return (
    <AriaRadio
      {...rest}
      onClick={onClick as AriaRadioProps['onClick']}
      inputRef={ref}
      value={String(value ?? radioId)}
      isDisabled={disabled}
      aria-labelledby={namedByLabel ? labelId : rest['aria-labelledby']}
      aria-describedby={
        [description && descriptionId, rest['aria-describedby']].filter(Boolean).join(' ') ||
        undefined
      }
      className={({isDisabled}) =>
        `${checkRoot} ag-check--radio${isDisabled ? ' ag-check--disabled' : ''}${className ? ` ${className}` : ''}`
      }
      style={style}
    >
      <span className={`${checkBox} tw:component:rounded-[50%]`}></span>
      <span className="ag-check__text tw:component:flex tw:component:flex-col">
        <span id={labelId}>{label}</span>
        {description && (
          <span
            id={descriptionId}
            className="ag-check__desc tw:component:text-sm tw:component:text-quiet"
          >
            {description}
          </span>
        )}
      </span>
    </AriaRadio>
  );
}
