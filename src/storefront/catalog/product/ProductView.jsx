// StorefrontProduct: the page inside the storefront shell.
import React from 'react';
import {Alert} from '../../../design-system/components/Alert/Alert.jsx';
import {ArchFrame} from '../../../design-system/components/ArchFrame/ArchFrame.jsx';
import {Breadcrumb} from '../../../design-system/components/Breadcrumb/Breadcrumb.jsx';
import {ErrorBoundary} from '../../../design-system/components/ErrorBoundary/ErrorBoundary.jsx';
import {ToastRegion} from '../../../design-system/components/ToastRegion/ToastRegion.jsx';
import {asList} from '../../shell/ui/as-list.js';
import {StorefrontProductLayout} from './components/StorefrontProductLayout/StorefrontProductLayout.jsx';
import {StorefrontProductGallery} from './components/StorefrontProductGallery/StorefrontProductGallery.jsx';
import {StorefrontProductHeading} from './components/StorefrontProductHeading/StorefrontProductHeading.jsx';
import {StorefrontProductConfiguration} from './components/StorefrontProductConfiguration/StorefrontProductConfiguration.jsx';
import {StorefrontProductPurchase} from './components/StorefrontProductPurchase/StorefrontProductPurchase.jsx';
import {StorefrontProductCare} from './components/StorefrontProductCare/StorefrontProductCare.jsx';
import {StorefrontProductAdded} from './components/StorefrontProductAdded/StorefrontProductAdded.jsx';
import {StorefrontProductSticky} from './components/StorefrontProductSticky/StorefrontProductSticky.jsx';
import {Shell} from '../../shell/components/Shell.jsx';
import {StorefrontProductRecent} from './components/StorefrontProductRecent/StorefrontProductRecent.jsx';

/** @param {{v: import('./product-contract.ts').ProductPresentation & Record<string, any>}} props */
export function View({v}) {
  const {model, purchase, configuration, care, confirmation} = v;
  const product = model.product;
  return (
    <Shell
      v={v}
      content={
        <StorefrontProductLayout
          breadcrumbs={
            <Breadcrumb
              label={v.t?.crumbs}
              className="tw:mb-5h"
              items={[
                {label: v.t?.shop, href: v.href?.shop},
                ...(v.t?.cat ? [{label: v.t.cat, href: v.category?.href}] : []),
                {label: v.t?.name}
              ]}
            />
          }
          gallery={
            product.images?.length ? (
              <StorefrontProductGallery
                key={v.productId}
                images={product.images}
                labels={{photos: v.t?.photos, slide: v.t?.slide, fullScreen: v.t?.fullScreen}}
              />
            ) : (
              <ArchFrame tone="product" placeholderLabel={v.photoUnavailable} />
            )
          }
          details={
            <>
              <StorefrontProductHeading
                product={model.details}
                nameKind={product.nameKind}
                subtitle={v.t?.sub}
                badge={v.t?.badge}
                unitPriceLabel={v.unitPriceLabel}
                stock={product.stock}
                stockNotice={v.stockNotice}
                copyLabel={v.t?.copyCode}
                onCopyCode={v.copyCode}
              />
              {configuration && <StorefrontProductConfiguration {...configuration} />}
              {purchase?.notice && (
                <Alert
                  id="vf-product-purchase-notice"
                  tabIndex={-1}
                  tone={purchase.notice.tone}
                  title={purchase.notice.title}
                />
              )}
              {purchase && (
                <StorefrontProductPurchase
                  summary={purchase.summary}
                  quantity={purchase.quantity}
                  save={purchase.save}
                  add={purchase.add}
                />
              )}
              {care && (
                <StorefrontProductCare
                  deliveryText={care.deliveryText}
                  inquiry={care.inquiry}
                  items={care.items}
                />
              )}
            </>
          }
          related={
            <ErrorBoundary resetKey={v.productId}>
              {/* Recently viewed comes from this browser's history; a bad entry mustn't take the page down. */}
              {v.hasRecent ? (
                <StorefrontProductRecent
                  products={asList(v.recent)}
                  resetKey={v.productId}
                  labels={{
                    eyebrow: v.t?.recentEb,
                    title: v.t?.recentA,
                    accent: v.t?.recentB,
                    count: v.t?.recentCount(asList(v.recent).length),
                    region: v.recentLabel,
                    previous: v.t?.recentPrev,
                    next: v.t?.recentNext,
                    photo: v.t?.photo,
                    save: v.t?.save
                  }}
                />
              ) : null}
            </ErrorBoundary>
          }
          feedback={
            <>
              {confirmation && (
                <StorefrontProductAdded
                  open={confirmation.open}
                  onClose={confirmation.onClose}
                  lines={confirmation.lines}
                  sums={confirmation.sums}
                  checkout={{href: v.href?.bag, onClick: confirmation.onCheckout}}
                  labels={{
                    title: confirmation.title ?? v.t?.added,
                    close: v.t?.dismiss,
                    checkout: v.t?.checkout,
                    continue: v.t?.keepShopping
                  }}
                />
              )}
              {v.toasts && (
                <ToastRegion
                  queue={v.toasts}
                  closeLabel={v.t?.dismiss}
                  className="vf-product-toasts"
                />
              )}
            </>
          }
        />
      }
      sticky={
        purchase?.add && <StorefrontProductSticky summary={purchase.summary} add={purchase.add} />
      }
    />
  );
}
