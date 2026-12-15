'use client';

import React from 'react';
import {cx} from '../../utils/cx.js';
import {useMergedRef} from '../../utils/refs.js';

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
}) {
  const photo = typeof image === 'string' ? {src: image} : image || {};
  const imgRef = React.useRef(null);
  const mergedRef = useMergedRef(imgRef, ref);
  const [loaded, setLoaded] = React.useState(false);
  const [failure, setFailure] = React.useState(null);
  const retry = !!photo.fallbackSrc && failure?.src === photo.src;
  const fallback = retry && failure.original;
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
    <picture className="ag-picture">
      {sources.map(source => (
        <source key={source.type} type={source.type} srcSet={source.srcSet} sizes={sizes} />
      ))}
      {img}
    </picture>
  );
}
