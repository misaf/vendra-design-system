'use client';

import React from 'react';
import type {RootAttributes} from '../../../../design-system/utils/root-attributes.js';
import {cx} from '../../../../design-system/utils/cx.js';
import {usePageLocale} from '../../../../design-system/utils/locale.js';
import {useMessages} from '../../../../design-system/utils/messages.js';
import {messages} from './messages.ts';
import {useMergedRef} from '../../../../design-system/utils/refs.js';

export interface TrustSealProps extends Omit<RootAttributes<HTMLAnchorElement>, 'children'> {
  /** The link. */
  ref?: React.Ref<HTMLAnchorElement>;
  /** Which seal: its name comes from messages (eNamad, Samandehi) unless `label` is given */
  kind: 'enamad' | 'samandehi' | (string & {});
  /** The seal's verification link, as the issuer's panel gives it */
  href: string;
  /** The seal's image URL, as the issuer's panel gives it; without one the seal's name shows */
  image?: string | null;
  /** Accessible name and fallback text. Default from messages by `kind` */
  label?: string;
  className?: string;
  style?: React.CSSProperties;
}

// A trust seal from the tenant's eNamad or Samandehi panel: the link and image URLs exactly as the
// panel gives them. Both carry referrerPolicy="origin", because the issuer checks which site shows
// the seal, and the link opens a new tab without noreferrer for the same reason. When there is no
// image, or it fails to load (blocked, offline), the seal's name stands in and the link still works.
export function TrustSeal({
  kind,
  href,
  image,
  label,
  className,
  style,
  ref,
  ...rest
}: TrustSealProps) {
  const {locale, ref: localeRef} = usePageLocale();
  const rootRef = useMergedRef(localeRef, ref);
  const text = useMessages('TrustSeal', messages, undefined, locale);
  const names: Record<string, string | undefined> = text;
  const name = label ?? (Object.hasOwn(names, kind) ? names[kind] : undefined) ?? kind;
  const [failedImage, setFailedImage] = React.useState<string | null | undefined>(null);
  const showImage = !!image && failedImage !== image;
  // The issuer's image may have failed before the client hydrated.
  const imageRef = React.useCallback(
    (node: HTMLImageElement | null) => {
      if (node?.complete && node.naturalWidth === 0) setFailedImage(image);
    },
    [image]
  );
  return (
    <a
      {...rest}
      ref={rootRef}
      href={href}
      target="_blank"
      rel="noopener"
      referrerPolicy="origin"
      className={cx(
        'ag-seal tw:component:inline-grid tw:component:place-items-center',
        !showImage && 'ag-seal--text',
        className
      )}
      style={style}
    >
      {showImage ? (
        <img
          ref={imageRef}
          src={image}
          alt={name}
          referrerPolicy="origin"
          width={64}
          height={72}
          loading="lazy"
          decoding="async"
          onError={() => setFailedImage(image)}
        />
      ) : (
        name
      )}
    </a>
  );
}
