'use client';

import React from 'react';
import {IconButton} from '../IconButton/IconButton.jsx';
import {cx} from '../../utils/cx.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';

// Flatten fragments, nested arrays and [data-snap-group] wrappers so each repeated item gets its own snap slot.
function flattenSnap(children) {
  const slots = [];
  const walk = (nodes, keyPrefix) => {
    React.Children.toArray(nodes).forEach(child => {
      const isGroup =
        React.isValidElement(child) &&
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
export function Carousel({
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
}) {
  const text = useMessages('Carousel', messages, {previous: prevLabel, next: nextLabel});
  const trackRef = React.useRef(null);
  const [scrollState, setScrollState] = React.useState({canPrev: false, canNext: false});
  const lastState = React.useRef(null);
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
  const scrollPage = React.useCallback(direction => {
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
  const itemKey = (item, i) => (item && item.id != null ? item.id : i);

  return (
    <div
      {...rest}
      className={cx(
        'ag-carousel',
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
