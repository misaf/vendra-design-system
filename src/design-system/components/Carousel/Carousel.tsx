'use client';

import React from 'react';
import {IconButton} from '../IconButton/IconButton.tsx';
import {cx} from '../../utils/cx.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';

import type {RootAttributes} from '../../utils/root-attributes.js';

export interface SnapScrollerState {
  canPrev: boolean;
  canNext: boolean;
}
export interface SnapScrollerHandle {
  /** Scroll ~one view toward the reading start / end (RTL-aware) */
  scrollPrev(): void;
  scrollNext(): void;
  readonly element: HTMLDivElement | null;
  readonly state: SnapScrollerState;
}
export interface SnapScrollerProps<Item = unknown> extends RootAttributes<HTMLDivElement> {
  /** Each item becomes its own snap slot. Fragments, nested arrays and elements with data-snap-group are flattened first. */
  children?: React.ReactNode;
  /** Alternative to children: data array rendered with renderItem (keyed by item.id when present) */
  items?: Item[];
  renderItem?: (item: Item, i: number) => React.ReactNode;
  /** wrap (default) = each item in .ag-carousel__item · contents = no wrappers; every direct child of the track is a snap item */
  itemAs?: 'wrap' | 'contents';
  /** Minimum item width on desktop. Default "200px" (ignored on mobile) */
  itemMin?: string;
  /** Items visible on desktop. Default 5 */
  perView?: number;
  /** Items visible under 768px. Default 2.3 (a peek of the next one) */
  perViewMobile?: number;
  /** Default "16px" */
  gap?: string;
  /** aria-label for the scroll region (keyboard focusable) */
  label: string;
  /** Built-in outline chevrons above the row; or drive SectionHeader's arrows instead */
  arrows?: boolean;
  prevLabel?: string;
  nextLabel?: string;
  /** Called when canPrev / canNext change */
  onScrollStateChange?: (s: SnapScrollerState) => void;
  /** Bleed past the page edge into the 16px mobile gutter. Default true */
  bleed?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

// Flatten fragments, nested arrays and [data-snap-group] wrappers so each repeated item gets its own snap slot.
function flattenSnap(children: React.ReactNode) {
  const slots: {node: React.ReactNode; key: string}[] = [];
  const walk = (nodes: React.ReactNode, keyPrefix: string) => {
    React.Children.toArray(nodes).forEach(child => {
      const isGroup =
        React.isValidElement<{children?: React.ReactNode; 'data-snap-group'?: unknown}>(child) &&
        (child.type === React.Fragment || (child.props && child.props['data-snap-group'] != null));
      if (isGroup) {
        walk(child.props.children, keyPrefix + String(child.key) + '/');
      } else {
        const ownKey = React.isValidElement(child) && child.key != null ? child.key : slots.length;
        slots.push({node: child, key: keyPrefix + ownKey});
      }
    });
  };
  walk(children, '');
  return slots;
}

// A horizontal scroll-snap row. Pass children, or `items` + `renderItem`. With `arrows` it shows
// its own prev/next buttons; otherwise drive it through `ref` (scrollPrev / scrollNext) and
// `onScrollStateChange`, e.g. from SectionHeader.
export function Carousel<Item>({
  children,
  items,
  renderItem,
  itemAs = 'wrap',
  itemMin = '200px',
  perView = 5,
  perViewMobile = 2.3,
  gap = '16px',
  label,
  arrows,
  prevLabel,
  nextLabel,
  onScrollStateChange,
  bleed = true,
  className = '',
  style,
  ref,
  ...rest
}: SnapScrollerProps<Item> & {ref?: React.Ref<SnapScrollerHandle>}) {
  const text = useMessages('Carousel', messages, {previous: prevLabel, next: nextLabel});
  const trackRef = React.useRef<HTMLDivElement>(null);
  const [scrollState, setScrollState] = React.useState({canPrev: false, canNext: false});
  const lastState = React.useRef<SnapScrollerState | null>(null);
  const onChangeRef = React.useRef(onScrollStateChange);
  React.useLayoutEffect(() => {
    onChangeRef.current = onScrollStateChange;
  }, [onScrollStateChange]);

  const measure = React.useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = track.scrollWidth - track.clientWidth;
    const position = Math.abs(track.scrollLeft);
    const next = {canPrev: position > 1, canNext: position < maxScroll - 1};
    const previous = lastState.current;
    if (previous && previous.canPrev === next.canPrev && previous.canNext === next.canNext) return;
    lastState.current = next;
    setScrollState(next);
    onChangeRef.current?.(next);
  }, []);

  // Scrolls most of a view back (-1) or forward (1), in reading direction.
  const scrollPage = React.useCallback((direction: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rtl = getComputedStyle(track).direction === 'rtl';
    const reduceMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({
      left: direction * (rtl ? -1 : 1) * track.clientWidth * 0.85,
      behavior: reduceMotion ? 'auto' : 'smooth'
    });
  }, []);

  React.useImperativeHandle(
    ref,
    () => ({
      scrollPrev: () => scrollPage(-1),
      scrollNext: () => scrollPage(1),
      get element() {
        return trackRef.current;
      },
      get state() {
        return scrollState;
      }
    }),
    [scrollPage, scrollState]
  );

  React.useEffect(() => {
    measure();
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [measure, children, items]);

  const layout = {
    '--carousel-item-min': itemMin,
    '--carousel-per-view': perView,
    '--carousel-per-view-mobile': perViewMobile,
    '--carousel-gap': gap,
    ...style
  };
  const itemKey = (item: Item, i: number) => (item as {id?: string | number} | null)?.id ?? i;

  return (
    <div
      {...rest}
      className={cx(
        'ag-carousel tw:component:relative',
        bleed && 'ag-carousel--bleed',
        itemAs === 'contents' && 'ag-carousel--contents',
        className
      )}
      style={layout}
    >
      {arrows && (
        <div className="ag-carousel__nav">
          <IconButton
            icon="chevron-left"
            label={text.previous}
            variant="secondary"
            size="sm"
            onClick={() => scrollPage(-1)}
            disabled={!scrollState.canPrev}
          />
          <IconButton
            icon="chevron-right"
            label={text.next}
            variant="secondary"
            size="sm"
            onClick={() => scrollPage(1)}
            disabled={!scrollState.canNext}
          />
        </div>
      )}
      <div
        ref={trackRef}
        className="ag-carousel__track"
        role="region"
        aria-label={label}
        tabIndex={0}
        onScroll={measure}
      >
        {itemAs === 'contents'
          ? items && renderItem
            ? items.map((item, i) => (
                <React.Fragment key={itemKey(item, i)}>{renderItem(item, i)}</React.Fragment>
              ))
            : children
          : [
              ...(items && renderItem
                ? items.map((item, i) => ({node: renderItem(item, i), key: 'i' + itemKey(item, i)}))
                : []),
              ...flattenSnap(children)
            ].map(({node, key}) => (
              <div className="ag-carousel__item" key={key}>
                {node}
              </div>
            ))}
      </div>
    </div>
  );
}
