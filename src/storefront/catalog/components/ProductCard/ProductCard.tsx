'use client';

import React from 'react';
import {Button, Link} from '../../../../design-system/utils/card-interactions.ts';
import {Badge} from '../../../../design-system/components/Badge/Badge.tsx';
import {IconButton} from '../../../../design-system/components/IconButton/IconButton.tsx';
import {Picture} from '../../../../design-system/components/Picture/Picture.tsx';
import {Price} from '../../../../design-system/components/Price/Price.tsx';
import {StockStatus} from '../StockStatus/StockStatus.tsx';
import {cx} from '../../../../design-system/utils/cx.js';
import {useMessages} from '../../../../design-system/utils/messages.js';
import {messages} from './messages.ts';

import type {RootAttributes} from '../../../../design-system/utils/root-attributes.js';

import type {Photo} from '../../../../design-system/components/Picture/Picture.tsx';

import type {Stock} from '../../../../design-system/utils/stock.js';

export interface ProductCardProps extends Omit<RootAttributes<HTMLDivElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** petal (default) or product (studio backdrop). */
  tone?: 'petal' | 'product';
  name: string;
  /** Use title for a product name. In Persian it uses Vazirmatn. Defaults to identifier. */
  nameKind?: 'title' | 'identifier';
  subtitle?: string;
  /** Pre-formatted price string (e.g. "$68" or "۱٬۲۰۰٬۰۰۰ تومان") */
  price: string;
  /** The price before a reduction, formatted the same way; Price strikes it through */
  compareAt?: string;
  /** commerce.stockStatus(product): shown under the price unless the product is in stock */
  stock?: Stock;
  /** A URL or a photo object (see Picture) */
  image?: Photo;
  /** Rendered width hints; defaults to the 2/3/4-column grid. Applied when the photo has candidates. */
  sizes?: string;
  /** All product photos, first is the cover. The second crossfades in on hover. Overrides image. */
  images?: Photo[];
  /** Cards in the first row a page shows: the cover loads at once, at high priority. Default lazy. */
  priority?: boolean;
  badge?: string;
  badgeTone?: 'neutral' | 'accent' | 'success' | 'warning' | 'info' | 'danger' | 'solid';
  /** arch = signature rounded-top window; soft = 8px corners */
  frame?: 'arch' | 'soft';
  favorite?: boolean;
  favoriteDisabled?: boolean;
  onFavorite?: () => void;
  /** Product URL. The name becomes <a href> with a stretched link over the whole card. onClick goes on that link; the component never calls preventDefault. */
  href?: string;
  /** Accessible name of the link. Default: name + " — " + price */
  linkLabel?: string;
  /** Without href: the name renders as a real <button> (stretched the same way) */
  onClick?: (e: React.MouseEvent) => void;
  placeholder?: string;
  favLabel?: string;
}

// The product name is the one interactive target: a React Aria Link (or Button without href) with a stretched ::after covering the card.
export function ProductCard({
  name,
  nameKind = 'identifier',
  subtitle,
  price,
  compareAt,
  stock,
  image,
  images,
  priority,
  sizes = '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw',
  badge,
  badgeTone = 'neutral',
  frame = 'arch',
  tone,
  favorite,
  favoriteDisabled,
  onFavorite,
  onClick,
  href,
  linkLabel,
  placeholder,
  favLabel,
  className,
  ref,
  ...rest
}: ProductCardProps) {
  'use memo';

  const text = useMessages('ProductCard', messages, {placeholder, favorite: favLabel});
  const photos = (images && images.length ? images : image ? [image] : []).map(photo =>
    typeof photo === 'string' ? {src: photo} : photo
  );
  // The second photo crossfades in on hover; it is decorative, so its alt is empty.
  const [mainPhoto, hoverPhoto] = photos;
  const renderPhoto = (photo: Exclude<Photo, string>, className?: string) => (
    <Picture
      image={photo}
      className={className}
      sizes={sizes}
      alt={className ? '' : photo.alt || name}
      priority={!className && priority}
      style={
        photo.crop
          ? {objectPosition: photo.crop, transform: 'scale(1.6)', transformOrigin: photo.crop}
          : undefined
      }
    />
  );
  const accessibleName =
    linkLabel ??
    (typeof name === 'string' && typeof price === 'string' ? name + ' — ' + price : undefined);
  const linked = !!(href || onClick);
  const title = href ? (
    <Link
      href={href}
      className="ag-product__link"
      aria-label={accessibleName}
      // Use the native click so Enter can cancel navigation before React Aria's key-up click.
      onClickCapture={onClick}
    >
      {name}
    </Link>
  ) : onClick ? (
    <Button className="ag-product__link" aria-label={accessibleName} onClick={onClick}>
      {name}
    </Button>
  ) : (
    name
  );
  return (
    <div
      {...rest}
      ref={ref}
      className={cx(
        'ag-product tw:component:relative tw:component:flex tw:component:flex-col tw:component:gap-3 tw:component:font-body tw:component:text-body',
        linked && 'ag-product--link',
        className
      )}
    >
      <div
        className={cx(
          'ag-product__media tw:component:relative tw:component:aspect-[4/5] tw:component:overflow-hidden tw:component:bg-[var(--surface-muted)]',
          'ag-product__media--' + frame,
          tone === 'product' && 'ag-arch--product'
        )}
      >
        {mainPhoto ? (
          renderPhoto(mainPhoto)
        ) : (
          <div className="ag-product__ph">{text.placeholder}</div>
        )}
        {hoverPhoto && renderPhoto(hoverPhoto, 'ag-product__alt')}
        {badge && (
          <Badge tone={badgeTone} className="ag-product__badge">
            {badge}
          </Badge>
        )}
        {onFavorite && (
          <IconButton
            icon="heart"
            label={text.favorite}
            variant="raised"
            size="sm"
            active={favorite}
            disabled={favoriteDisabled}
            className="ag-product__fav"
            onClick={event => {
              event.stopPropagation();
              onFavorite();
            }}
          />
        )}
      </div>
      <div>
        <h3 className={cx('ag-product__name', nameKind === 'title' && 'ag-product__name--title')}>
          {title}
        </h3>
        <div className="ag-product__meta tw:component:flex tw:component:flex-col tw:component:gap-1">
          <span className="ag-product__sub">{subtitle}</span>
          <Price value={price} compareAt={compareAt} size="md" className="ag-product__price" />
        </div>
        {stock && <StockStatus stock={stock} hideInStock size="sm" className="ag-product__stock" />}
      </div>
    </div>
  );
}
