import {AddLiveProduct} from '../../cart/bag/AddLiveProduct';
// StorefrontProduct: the page inside the storefront shell.
import React from 'react';
import {Alert} from '../../../design-system/components/Alert/Alert.jsx';
import {ArchFrame} from '../../../design-system/components/ArchFrame/ArchFrame.jsx';
import {Breadcrumb} from '../../../design-system/components/Breadcrumb/Breadcrumb.jsx';
import {IconButton} from '../../../design-system/components/IconButton/IconButton.jsx';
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

export function View({v}) {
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
            v.productImages?.length ? (
              <StorefrontProductGallery
                key={v.productId}
                images={v.productImages}
                labels={{photos: v.t?.photos, slide: v.t?.slide, fullScreen: v.t?.fullScreen}}
              />
            ) : (
              <ArchFrame tone="product" placeholderLabel={v.photoUnavailable} />
            )
          }
          details={
            <>
              <StorefrontProductHeading
                product={v.details}
                subtitle={v.t?.sub}
                badge={v.t?.badge}
                unitPriceLabel={v.unitPriceLabel}
                stock={v.stock}
                stockNotice={v.stockNotice}
                copyLabel={v.t?.copyCode}
                onCopyCode={v.copyCode}
              />
              {v.live ? (
                <>
                  {v.liveSave && (
                    <IconButton
                      icon="heart"
                      label={v.t.saveDesign}
                      variant="secondary"
                      size="lg"
                      active={v.liveSave.fav}
                      onClick={v.liveSave.toggleFav}
                      disabled={v.liveSave.favoriteDisabled}
                      className="vf-product-save"
                    />
                  )}
                  {v.liveOrdering && v.stock && v.laravelProductId ? (
                    <AddLiveProduct productId={v.laravelProductId} lang={v.lang} href={v.href} />
                  ) : (
                    <Alert tone="info" title={v.orderingUnavailable} />
                  )}
                </>
              ) : (
                <>
                  <StorefrontProductConfiguration
                    showSizes={v.hasSizes}
                    sizes={asList(v.sizes)}
                    size={v.size}
                    onSizeChange={v.setSize}
                    showAddons={!!v.addons?.length}
                    addons={asList(v.addons)}
                    labels={{size: v.t?.size, extras: v.t?.extras}}
                  />
                  <StorefrontProductPurchase
                    summary={{label: v.selectionTotalLabel, total: v.totalLabel, hint: v.totalHint}}
                    quantity={{
                      value: v.qty,
                      max: v.qtyMax,
                      labels: v.qtyLabels,
                      onChange: v.setQty
                    }}
                    save={{label: v.t?.saveDesign, active: v.fav, onClick: v.toggleSave}}
                    add={{label: v.addLabel, disabled: v.unavailable, onClick: v.add}}
                  />
                  <StorefrontProductCare
                    deliveryText={v.t?.ship}
                    inquiry={{href: v.waHref, label: v.t?.askWa}}
                    items={v.faq}
                  />
                </>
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
            !v.live && (
              <>
                <StorefrontProductAdded
                  open={v.addedOpen}
                  onClose={v.closeAdded}
                  lines={v.addedLines}
                  sums={v.addedSums}
                  checkout={{href: v.href?.bag, onClick: v.checkout}}
                  labels={{
                    title: v.t?.added,
                    close: v.t?.dismiss,
                    checkout: v.t?.checkout,
                    continue: v.t?.keepShopping
                  }}
                />
                <ToastRegion
                  queue={v.toasts}
                  closeLabel={v.t?.dismiss}
                  className="vf-product-toasts"
                />
              </>
            )
          }
        />
      }
      sticky={
        !v.live && (
          <StorefrontProductSticky
            summary={{label: v.selectionTotalLabel, total: v.totalLabel}}
            add={{label: v.addLabel, disabled: v.unavailable, onClick: v.add}}
          />
        )
      }
    />
  );
}
