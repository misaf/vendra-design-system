'use client';

import React from 'react';
import {Button, Dialog, Modal, ModalOverlay} from 'react-aria-components';
import {IconButton} from '../IconButton/IconButton.tsx';
import {Picture} from '../Picture/Picture.tsx';
import {cx} from '../../utils/cx.js';
import {format} from '../../utils/format.js';
import {useMessages} from '../../utils/messages.js';
import {useLocaleConfig, usePageLocale} from '../../utils/locale.js';
import {useDensity} from '../../utils/density.js';
import {messages} from './messages.js';
import {useMergedRef} from '../../utils/refs.js';

import type {AriaWidgetAttributes} from '../../utils/root-attributes.js';

import type {Photo} from '../Picture/Picture.tsx';

export interface LightboxItem {
  /** A stable key for the item, e.g. the product code */
  id: string | number;
  /** Its photos (see Picture); dots move between them when there are several */
  images: Photo[];
  /** Shown under the photo: the code, the kind, the price… */
  caption?: React.ReactNode;
}
export interface LightboxProps extends AriaWidgetAttributes<HTMLElement> {
  /** The dialog element (while open). */
  ref?: React.Ref<HTMLElement>;
  items: LightboxItem[];
  /** The item on screen; null (or out of range) keeps the viewer closed */
  index: number | null;
  /** Previous/next, an arrow key or a swipe asked for this item */
  onIndexChange?: (index: number) => void;
  /** Esc or × */
  onClose?: () => void;
  /** The dialog's accessible name. Default: "Photo viewer" in the page's language */
  label?: string;
  previousLabel?: string;
  nextLabel?: string;
  closeLabel?: string;
  /** Buttons beside the caption, or a function of the item on screen and its index */
  actions?: React.ReactNode | ((item: LightboxItem, index: number) => React.ReactNode);
  /** Applied when a photo has candidates. Default '100vw' */
  sizes?: string;
  className?: string;
}
/** A full-screen React Aria modal showing one item's photo at a time: ←/→, swipe and previous/next move through the items (mirrored in RTL), Esc closes, focus returns to the opener. */

// How far a finger has to travel sideways before a swipe changes the item.
const SWIPE_MIN = 48;
const photoSrc = (photo: Photo | undefined) => (typeof photo === 'string' ? photo : photo?.src);

// One item at a time, as large as the screen allows, on a dark full-screen modal (React Aria):
// previous/next buttons, ←/→ and a sideways swipe move through `items` (mirrored in RTL), dots move
// through the current item's photos, Esc or × close it and focus returns to the opener. The
// position ("3 of 14") is announced as it changes; the neighbours' first photos load ahead.
export function Lightbox({
  items = [],
  index,
  onIndexChange,
  onClose,
  label,
  previousLabel,
  nextLabel,
  closeLabel,
  actions,
  sizes = '100vw',
  className,
  ref,
  ...rest
}: LightboxProps) {
  const {locale, ref: localeRef} = usePageLocale();
  const density = useDensity();
  const text = useMessages(
    'Lightbox',
    messages,
    {label, previous: previousLabel, next: nextLabel, close: closeLabel},
    locale
  );
  const language = useLocaleConfig(locale).code;
  const count = items.length;
  const open = index != null && index >= 0 && index < count;
  const item = open ? items[index] : null;
  const photos = item ? item.images || [] : [];
  const [photoIndex, setPhotoIndex] = React.useState(0);
  const [previousIndex, setPreviousIndex] = React.useState(index);
  if (index !== previousIndex) {
    setPreviousIndex(index);
    setPhotoIndex(0);
  }
  const frameRef = React.useRef<HTMLElement>(null);
  const mergedRef = useMergedRef(frameRef, localeRef, ref);
  const swipe = React.useRef<{x: number; y: number} | null>(null);

  // Next or Previous turns disabled at either end and drops focus to the page; keep it in the
  // viewer, so the arrow keys and Esc still reach it.
  React.useEffect(() => {
    const frame = frameRef.current;
    if (frame && !frame.contains(document.activeElement)) frame.focus();
  }, [index]);

  const goTo = (target: number) => {
    if (target >= 0 && target < count && target !== index && onIndexChange) onIndexChange(target);
  };
  const rtl = () => !!frameRef.current && getComputedStyle(frameRef.current).direction === 'rtl';

  // Arrow keys move between items while focus is in the viewer (not in a field, nor in a dialog
  // opened on top of it).
  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const frame = frameRef.current;
      const target = event.target as HTMLElement;
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (!frame || !frame.contains(target) || target.closest('input, textarea, select')) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const forward = (event.key === 'ArrowRight') !== rtl();
      goTo(index! + (forward ? 1 : -1));
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  });

  // The neighbours' first photos load while this one is on screen.
  React.useEffect(() => {
    if (!open) return;
    [items[index - 1], items[index + 1]].forEach(neighbour => {
      const src = neighbour && photoSrc((neighbour.images || [])[0]);
      if (src) new Image().src = src;
    });
  }, [open, index, items]);

  const numbers = (value: number) => format.number(value, language);
  const fill = (template: string, current: number, total: number) =>
    template.replace('{index}', numbers(current)).replace('{count}', numbers(total));
  const photo = photos[Math.min(photoIndex, photos.length - 1)];

  return (
    <ModalOverlay
      isOpen={open}
      onOpenChange={isOpen => !isOpen && onClose && onClose()}
      isDismissable={false}
      className="ag-lightbox__overlay"
      data-density={density}
    >
      <Modal className={cx('ag-lightbox', className)}>
        <Dialog
          {...rest}
          role="dialog"
          aria-label={label ?? rest['aria-label'] ?? text.label}
          className="ag-lightbox__frame ag-on-inverse"
          ref={mergedRef}
        >
          {open && item && (
            <>
              <div className="ag-lightbox__bar">
                <span className="ag-lightbox__position" aria-live="polite">
                  {fill(text.position, index + 1, count)}
                </span>
                <IconButton icon="x" label={text.close} inverse onClick={onClose} />
              </div>
              <div
                className="ag-lightbox__stage"
                onPointerDown={event => {
                  swipe.current = {x: event.clientX, y: event.clientY};
                }}
                onPointerUp={event => {
                  const start = swipe.current;
                  swipe.current = null;
                  if (!start) return;
                  const dx = event.clientX - start.x,
                    dy = event.clientY - start.y;
                  if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy)) return;
                  goTo(index + (dx < 0 !== rtl() ? 1 : -1));
                }}
                onPointerCancel={() => {
                  swipe.current = null;
                }}
              >
                {photo && (
                  <Picture
                    key={index + ':' + photoIndex}
                    image={photo}
                    sizes={sizes}
                    priority
                    draggable={false}
                    className="ag-lightbox__photo"
                  />
                )}
                {count > 1 && (
                  <>
                    <IconButton
                      icon="chevron-left"
                      label={text.previous}
                      variant="raised"
                      size="lg"
                      disabled={index === 0}
                      onClick={() => goTo(index - 1)}
                      className="ag-lightbox__step ag-lightbox__step--previous"
                    />
                    <IconButton
                      icon="chevron-right"
                      label={text.next}
                      variant="raised"
                      size="lg"
                      disabled={index === count - 1}
                      onClick={() => goTo(index + 1)}
                      className="ag-lightbox__step ag-lightbox__step--next"
                    />
                  </>
                )}
              </div>
              {photos.length > 1 && (
                <div className="ag-lightbox__dots tw:component:flex">
                  {photos.map((_, i) => (
                    <Button
                      key={i}
                      className="ag-lightbox__dot"
                      aria-label={fill(text.photo, i + 1, photos.length)}
                      aria-current={i === photoIndex ? 'true' : undefined}
                      onPress={() => setPhotoIndex(i)}
                    >
                      <span></span>
                    </Button>
                  ))}
                </div>
              )}
              {(item.caption || actions) && (
                <div className="ag-lightbox__caption">
                  <div className="ag-lightbox__text">{item.caption}</div>
                  {actions && (
                    <div className="ag-lightbox__actions">
                      {typeof actions === 'function' ? actions(item, index) : actions}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
