'use client';

import React from 'react';
import {Button} from 'react-aria-components';
import {Picture} from '../Picture/Picture.tsx';
import {cx} from '../../utils/cx.js';

import type {RootAttributes} from '../../utils/root-attributes.js';

import type {Photo} from '../Picture/Picture.tsx';

export interface GalleryProps extends Omit<RootAttributes<HTMLDivElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** URLs or photo objects (see Picture); the first loads at once, the rest lazily */
  images: Photo[];
  /** Default '(max-width: 767px) 100vw, 540px'. Applied per image when it has candidates. */
  sizes?: string;
  frame?: 'arch' | 'soft';
  /** CSS aspect-ratio, default '3/4' */
  aspect?: string;
  /** aria-label for the carousel region */
  label?: string;
  /** Localized slide / dot label, e.g. (i,n) => `${i} از ${n}` */
  slideLabel?: (i: number, n: number) => string;
  /** Reports the zero-based active slide after scrolling or choosing a dot. */
  onIndexChange?: (index: number) => void;
  className?: string;
}

// Product photos (Picture: a URL or a photo object) in a swipeable scroll-snap track with dot buttons (React Aria); RTL scrolls the
// other way.
// The track is focusable so keyboard users can scroll it with the arrow keys (axe: scrollable-region-focusable).
export function Gallery({
  images = [],
  sizes = '(max-width: 767px) 100vw, 540px',
  frame = 'arch',
  aspect = '3/4',
  label,
  slideLabel = (i, n) => i + ' / ' + n,
  onIndexChange,
  className = '',
  ref,
  ...rest
}: GalleryProps) {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const [currentSlide, setCurrentSlide] = React.useState(0);
  const count = images.length;
  const onScroll = () => {
    const track = trackRef.current;
    if (!track || !track.clientWidth || !count) return;
    const slide = Math.min(count - 1, Math.round(Math.abs(track.scrollLeft) / track.clientWidth));
    if (slide !== currentSlide) {
      setCurrentSlide(slide);
      onIndexChange?.(slide);
    }
  };
  const goTo = (slide: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rtl = getComputedStyle(track).direction === 'rtl';
    track.scrollTo({left: (rtl ? -1 : 1) * slide * track.clientWidth});
  };
  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-roledescription="carousel"
      aria-label={label ?? rest['aria-label']}
      className={cx('ag-gallery tw:component:flex tw:component:flex-col', className)}
    >
      <div
        ref={trackRef}
        onScroll={onScroll}
        tabIndex={0}
        className={cx('ag-gallery__track', 'ag-product__media--' + frame)}
        style={{aspectRatio: aspect}}
      >
        {images.map((image, i) => (
          <div
            key={i}
            className="ag-gallery__slide"
            role="group"
            aria-roledescription="slide"
            aria-label={slideLabel(i + 1, count)}
          >
            <Picture image={image} sizes={sizes} priority={i === 0} />
          </div>
        ))}
      </div>
      {count > 1 && (
        <div className="ag-gallery__dots">
          {images.map((_, i) => (
            <Button
              key={i}
              className="ag-gallery__dot"
              aria-label={slideLabel(i + 1, count)}
              aria-current={i === currentSlide ? 'true' : undefined}
              onPress={() => goTo(i)}
            >
              <span></span>
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
