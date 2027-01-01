'use client';

import React from 'react';
import type {RootAttributes} from '../../utils/root-attributes.js';
import {Focusable, Tooltip as AriaTooltip, TooltipTrigger} from 'react-aria-components';
import {cx} from '../../utils/cx.js';
import {useMergedRef} from '../../utils/refs.js';

export interface TooltipProps extends Omit<RootAttributes<HTMLSpanElement>, 'content'> {
  /** The trigger's wrapper. */
  ref?: React.Ref<HTMLSpanElement>;
  content: React.ReactNode;
  placement?: 'top' | 'bottom';
  /** Force visible (previews) */
  open?: boolean;
  children: React.ReactNode;
}
/** React Aria tooltip: hover (after 300ms) and keyboard focus show it, a tap toggles it on touch, Esc hides it. It describes the trigger while shown. */

// A tooltip on React Aria (WCAG 1.4.13): it shows on hover and keyboard focus, describes its trigger
// (aria-describedby) while shown, and Esc dismisses it. React Aria ignores touch, so a tap on the
// trigger toggles it too, and a tap anywhere else hides it. The trigger is a React Aria button
// (Button, IconButton) or a native focusable element.
export function Tooltip({
  content,
  placement = 'top',
  open,
  children,
  className,
  onPointerUp,
  ref,
  ...rest
}: TooltipProps) {
  const [tapped, setTapped] = React.useState(false);
  const wrapperRef = React.useRef<HTMLSpanElement>(null);
  const mergedRef = useMergedRef(wrapperRef, ref);
  React.useEffect(() => {
    if (!tapped) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node && wrapperRef.current?.contains(event.target)))
        setTapped(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [tapped]);
  // Template runtimes pass even a single child as an array, so unwrap a lone element first. A
  // native element (a plain <button>) needs Focusable to reach React Aria's trigger props.
  const childList = React.Children.toArray(children);
  const onlyChild =
    childList.length === 1 && React.isValidElement(childList[0]) ? childList[0] : null;
  const trigger =
    onlyChild && typeof onlyChild.type === 'string' ? (
      <Focusable>
        {onlyChild as React.ReactElement<React.HTMLAttributes<HTMLElement>, string>}
      </Focusable>
    ) : (
      children
    );
  return (
    <TooltipTrigger
      isOpen={open || tapped ? true : undefined}
      onOpenChange={isOpen => !isOpen && setTapped(false)}
      delay={300}
      closeDelay={200}
    >
      <span
        {...rest}
        ref={mergedRef}
        className={cx('ag-tip tw:component:inline-flex', className)}
        onPointerUp={event => {
          onPointerUp?.(event);
          if (!event.defaultPrevented && event.pointerType === 'touch') setTapped(shown => !shown);
        }}
      >
        {trigger}
      </span>
      <AriaTooltip
        placement={placement === 'bottom' ? 'bottom' : 'top'}
        offset={8}
        className={cx('ag-tip__bubble', placement === 'bottom' && 'ag-tip__bubble--bottom')}
      >
        {content}
      </AriaTooltip>
    </TooltipTrigger>
  );
}
