'use client';

import React from 'react';
import {cx} from '../../utils/cx.js';
import {useMergedRef} from '../../utils/refs.js';

import type {DataAttributes} from '../../utils/root-attributes.js';

/** A photo: a URL, or what commerce.imageFromApi returns for an API Multimedia record. */
export type Photo =
  | string
  | {
      src: string;
      /** Fallback image when the source becomes unavailable. */
      fallbackSrc?: string;
      /** Candidates in the photo's own format, e.g. "rose-480.jpg 480w, rose-960.jpg 960w" */
      srcSet?: string;
      /** Smaller formats the browser picks first when it reads them, e.g. AVIF then WebP */
      sources?: Array<{type: string; srcSet: string}>;
      /** Intrinsic size in pixels, so the page reserves the space before the photo loads */
      width?: number;
      height?: number;
      /** A tiny blurred data: URI shown until the photo has loaded */
      placeholder?: string;
      /** Used when the component isn't given its own alt; '' marks the photo decorative */
      alt?: string;
      /** object-position for a zoomed detail crop (ProductCard), e.g. "50% 30%" */
      crop?: string;
    };

export interface PictureProps
  extends
    Omit<
      React.ImgHTMLAttributes<HTMLImageElement>,
      'src' | 'srcSet' | 'width' | 'height' | 'loading'
    >,
    DataAttributes {
  /** The img. */
  ref?: React.Ref<HTMLImageElement>;
  image?: Photo;
  /** Overrides image.alt. Default ''. */
  alt?: string;
  /** The width the layout shows the photo at, e.g. "(max-width: 640px) 50vw, 25vw". Applied when there are candidates. */
  sizes?: string;
  /** The photo a page shows first (top of the product page, first cards): loads at once, at high priority. Default: lazy. */
  priority?: boolean;
}

// One photo, at the size the layout shows it. `image` is a URL or {src, srcSet, sources, width,
// height, placeholder, alt}: `sources` adds AVIF/WebP candidates in a <picture> for browsers that
// read them, and `placeholder` (a tiny blurred data URI) shows until the photo has loaded. Photos
// load lazily; `priority` loads the first one a page shows at once.
export function Picture({
  image,
  alt,
  sizes,
  priority,
  className,
  style,
  onLoad: onPhotoLoad,
  onError: onPhotoError,
  ref,
  ...rest
}: PictureProps) {
  const photo: Partial<Exclude<Photo, string>> =
    typeof image === 'string' ? {src: image} : image || {};
  const imgRef = React.useRef<HTMLImageElement>(null);
  const mergedRef = useMergedRef(imgRef, ref);
  const [loaded, setLoaded] = React.useState(false);
  const [failure, setFailure] = React.useState<{src: string | undefined; original: boolean} | null>(
    null
  );
  const retry = !!photo.fallbackSrc && failure?.src === photo.src;
  const fallback = retry && failure?.original;
  const src = fallback ? photo.fallbackSrc : photo.src;
  const srcSet = retry ? undefined : photo.srcSet;
  const sources = retry ? [] : photo.sources || [];
  const canRecover = photo.fallbackSrc && !fallback && photo.fallbackSrc !== src;
  const failedOriginal = retry || (!srcSet && !sources.length);
  // A photo may finish or fail before hydration attaches the browser handlers.
  React.useEffect(() => {
    const img = imgRef.current;
    setLoaded(!!(img && img.complete && img.naturalWidth));
    if (!img?.complete || !img.currentSrc || img.naturalWidth) return;

    // Density correction can round a valid responsive image's natural width to zero.
    const candidate = img.currentSrc;
    let active = true;
    img.decode().then(
      () => {
        if (active && img.currentSrc === candidate) setLoaded(true);
      },
      () => {
        if (
          active &&
          img.currentSrc === candidate &&
          canRecover &&
          (!retry || candidate === img.src)
        )
          setFailure({src: photo.src, original: failedOriginal});
      }
    );
    return () => {
      active = false;
    };
  }, [src, photo.src, canRecover, retry, failedOriginal]);
  if (!src) return null;
  const img = (
    <img
      {...rest}
      ref={mergedRef}
      className={cx(className, !loaded && photo.placeholder && 'ag-picture--waiting')}
      src={src}
      srcSet={srcSet}
      sizes={srcSet || sources.length ? sizes : undefined}
      width={photo.width}
      height={photo.height}
      alt={alt ?? photo.alt ?? ''}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? undefined : 'async'}
      fetchPriority={priority ? 'high' : undefined}
      style={
        !loaded && photo.placeholder
          ? {backgroundImage: 'url("' + photo.placeholder.replace(/"/g, '%22') + '")', ...style}
          : style
      }
      onError={event => {
        // A conversion may have disappeared while the original is still available.
        if (canRecover) setFailure({src: photo.src, original: failedOriginal});
        onPhotoError?.(event);
      }}
      onLoad={event => {
        setLoaded(true);
        if (onPhotoLoad) onPhotoLoad(event);
      }}
    />
  );
  if (!sources.length) return img;
  return (
    <picture className="ag-picture tw:component:contents">
      {sources.map(source => (
        <source key={source.type} type={source.type} srcSet={source.srcSet} sizes={sizes} />
      ))}
      {img}
    </picture>
  );
}
