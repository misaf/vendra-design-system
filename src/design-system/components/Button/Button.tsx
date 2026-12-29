'use client';

import React from 'react';
import {
  Button as AriaButton,
  Link,
  type ButtonProps as AriaButtonProps,
  type LinkProps as AriaLinkProps
} from 'react-aria-components';
import type {VariantProps} from 'tailwind-variants/lite';
import type {DataAttributes} from '../../utils/root-attributes.js';
import {Icon} from '../Icon/Icon.jsx';
import {Spinner} from '../Spinner/Spinner.jsx';
import {buttonVariants} from '../Button/button-styles.ts';
import {useMergedRef} from '../../utils/refs.js';

export type ButtonDOMProps = Pick<
  React.HTMLAttributes<HTMLButtonElement | HTMLAnchorElement>,
  | 'id'
  | 'className'
  | 'style'
  | 'dir'
  | 'lang'
  | 'hidden'
  | 'translate'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-describedby'
  | 'aria-details'
  | 'aria-haspopup'
  | 'aria-expanded'
  | 'aria-controls'
  | 'aria-pressed'
  | 'aria-current'
  | 'onClickCapture'
  | 'onPointerDownCapture'
  | 'onAuxClick'
  | 'onContextMenu'
  | 'onDoubleClick'
  | 'onMouseDown'
  | 'onMouseEnter'
  | 'onMouseLeave'
  | 'onMouseMove'
  | 'onMouseOut'
  | 'onMouseOver'
  | 'onMouseUp'
  | 'onTouchStart'
  | 'onTouchMove'
  | 'onTouchEnd'
  | 'onTouchCancel'
  | 'onPointerDown'
  | 'onPointerMove'
  | 'onPointerUp'
  | 'onPointerCancel'
  | 'onPointerEnter'
  | 'onPointerLeave'
  | 'onPointerOver'
  | 'onPointerOut'
  | 'onScroll'
  | 'onWheel'
  | 'onAnimationStart'
  | 'onAnimationEnd'
  | 'onTransitionEnd'
> &
  Pick<
    AriaButtonProps,
    | 'onClick'
    | 'onFocus'
    | 'onBlur'
    | 'onKeyDown'
    | 'onKeyUp'
    | 'autoFocus'
    | 'type'
    | 'name'
    | 'value'
    | 'form'
    | 'formAction'
    | 'formEncType'
    | 'formMethod'
    | 'formNoValidate'
    | 'formTarget'
  > &
  DataAttributes & {disabled?: boolean};

type Variants = VariantProps<typeof buttonVariants>;

export interface ButtonProps
  extends ButtonDOMProps, Pick<AriaLinkProps, 'href' | 'target' | 'rel'> {
  variant?: NonNullable<Variants['variant']>;
  size?: NonNullable<Variants['size']>;
  block?: boolean;
  /** The button, or the link with `href`. */
  ref?: React.Ref<HTMLButtonElement | HTMLAnchorElement>;
  /** Lucide icon name before label (inline-start, flips side in RTL) */
  iconStart?: string;
  iconEnd?: string;
  /** Shows a spinner in place of iconStart; the button stays focusable but can't be pressed (pending interactions are blocked). Keep the label — don't swap it for "Loading…". */
  loading?: boolean;
  /** Announced politely while loading, e.g. "Placing your order" */
  loadingLabel?: string;
  children?: React.ReactNode;
}

// href → React Aria's Link (navigation; in-site links go through VendraProvider's navigate); no href
// → React Aria's Button (action), with onClick, type, disabled and the ARIA button attributes. A
// disabled link renders without its href, aria-disabled.
// loading: spinner replaces iconStart, label stays (width doesn't jump), the button is pending (it
// keeps focus but can't be pressed); loadingLabel is announced to screen readers.
export function Button({
  variant = 'primary',
  size = 'md',
  iconStart,
  iconEnd,
  block,
  className = '',
  children,
  type = 'button',
  href,
  target,
  rel,
  disabled,
  loading,
  loadingLabel,
  autoFocus,
  ref,
  ...rest
}: ButtonProps) {
  const buttonRef = React.useRef<HTMLButtonElement | HTMLAnchorElement>(null);
  const mergedRef = useMergedRef(buttonRef, ref);
  React.useEffect(() => {
    const button = buttonRef.current;
    const form = button instanceof HTMLButtonElement ? button.form : null;
    if (!loading || type !== 'submit' || !form) return;
    // A form with one text field can submit implicitly even without a submit button.
    const preventPendingSubmit = (event: SubmitEvent) => {
      if (!event.submitter || event.submitter === button) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    form.addEventListener('submit', preventPendingSubmit, true);
    return () => form.removeEventListener('submit', preventPendingSubmit, true);
  }, [loading, href, type, rest.form]);
  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 20 : 18;
  const classes = buttonVariants({
    variant,
    size,
    block,
    loading,
    disabledLink: href != null && (disabled || loading),
    className
  });
  const content = (
    <>
      {loading ? (
        <Spinner size={iconSize} decorative />
      ) : (
        iconStart && <Icon name={iconStart} size={iconSize} />
      )}
      {children}
      {!loading && iconEnd && <Icon name={iconEnd} size={iconSize} />}
      {loading && loadingLabel && (
        <span className="ag-sr-only" role="status">
          {loadingLabel}
        </span>
      )}
    </>
  );
  if (href != null) {
    const {onClick, onClickCapture, ...linkProps} = rest;
    return (
      <Link
        {...linkProps}
        // React Aria synthesizes onClick at key-up, after Enter's native link activation.
        // Use the native click so the callback can cancel navigation for every input method.
        onClickCapture={disabled || loading ? undefined : (onClick ?? onClickCapture)}
        ref={mergedRef}
        href={disabled || loading ? undefined : href}
        target={target}
        rel={rel ?? (target === '_blank' ? 'noopener noreferrer' : undefined)}
        isDisabled={disabled || loading}
        autoFocus={autoFocus}
        className={classes}
        data-loading={loading || undefined}
      >
        {content}
      </Link>
    );
  }
  // Keep pending announcements as text in the component. React Aria's isPending announcement
  // references this button's ID, which becomes dangling if completion unmounts the button.
  const pendingProps = loading
    ? Object.fromEntries(
        Object.entries(rest).filter(
          ([key]) =>
            !key.startsWith('on') ||
            /Focus|Blur|Hover|Pointer(Enter|Leave|Over|Out)|Mouse(Enter|Leave|Over|Out)/.test(key)
        )
      )
    : rest;
  return (
    <AriaButton
      {...pendingProps}
      ref={mergedRef}
      type={loading && type === 'submit' ? 'button' : type}
      isDisabled={disabled}
      onPointerDownCapture={
        disabled || loading
          ? event => {
              // Do not start React Aria's delayed click fallback on an unavailable control.
              // Otherwise a gesture begun while disabled can replay after recovery enables it.
              event.preventDefault();
              event.stopPropagation();
            }
          : rest.onPointerDownCapture
      }
      aria-disabled={loading || undefined}
      onClickCapture={
        loading
          ? event => {
              event.preventDefault();
              event.stopPropagation();
            }
          : rest.onClickCapture
      }
      className={classes}
      data-loading={loading || undefined}
    >
      {content}
    </AriaButton>
  );
}
