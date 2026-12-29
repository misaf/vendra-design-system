'use client';

import React from 'react';
import {Radio, type RadioProps as AriaRadioProps} from 'react-aria-components';
import type {VariantProps} from 'tailwind-variants/lite';
import type {RadioProps} from '../Radio/Radio.tsx';
import {choiceTileStyles} from './choice-tile-styles.ts';

export interface ChoiceTileProps extends Omit<RadioProps, 'label'> {
  /** The tile's accessible label. */
  label: React.ReactNode;
  /** sm = 44px, md = 56px, before density scaling. */
  size?: NonNullable<VariantProps<typeof choiceTileStyles>['size']>;
}

// One selectable tile (a React Aria radio) inside a ChoiceGroup, which holds the chosen value. The
// label alone names the tile; the description is read after it, so it never becomes part of the name.
export function ChoiceTile({
  label,
  description,
  value,
  disabled,
  size = 'md',
  className = '',
  ref,
  onClick,
  ...rest
}: ChoiceTileProps) {
  const styles = choiceTileStyles({size});
  const tileId = React.useId();
  const labelId = tileId + '-label';
  const descriptionId = tileId + '-desc';
  const namedByLabel = description && label && !rest['aria-label'] && !rest['aria-labelledby'];
  return (
    <Radio
      {...rest}
      onClick={onClick as AriaRadioProps['onClick']}
      inputRef={ref}
      value={String(value)}
      isDisabled={disabled}
      aria-labelledby={namedByLabel ? labelId : rest['aria-labelledby']}
      aria-describedby={
        [description && descriptionId, rest['aria-describedby']].filter(Boolean).join(' ') ||
        undefined
      }
      className={({isSelected}) =>
        styles.base({className: `${isSelected ? 'ag-choice--selected ' : ''}${className}`})
      }
    >
      <span id={labelId} className={styles.label()}>
        {label}
      </span>
      {description && (
        <span id={descriptionId} className={styles.description()}>
          {description}
        </span>
      )}
    </Radio>
  );
}
