import {CatalogPaging} from '../CatalogPaging.jsx';
// StorefrontShop: the page inside the storefront shell.
import React from 'react';
import {SectionHeader} from '../../../design-system/components/SectionHeader/SectionHeader.jsx';
import {asList} from '../../shell/ui/as-list.js';
import {StorefrontShopLayout} from './components/StorefrontShopLayout/StorefrontShopLayout.jsx';
import {StorefrontShopCategories} from './components/StorefrontShopCategories/StorefrontShopCategories.jsx';
import {StorefrontShopSidebarFilters} from './components/StorefrontShopSidebarFilters/StorefrontShopSidebarFilters.jsx';
import {StorefrontShopFilterDialog} from './components/StorefrontShopFilterDialog/StorefrontShopFilterDialog.jsx';
import {StorefrontShopToolbar} from './components/StorefrontShopToolbar/StorefrontShopToolbar.jsx';
import {StorefrontShopResults} from './components/StorefrontShopResults/StorefrontShopResults.jsx';
import {Shell} from '../../shell/components/Shell.jsx';

export function View({v}) {
  return (
    <Shell
      v={v}
      content={
        <StorefrontShopLayout
          heading={
            <SectionHeader
              level="h1"
              eyebrow={v.t?.eyebrow}
              title={v.t?.titleA}
              accent={v.t?.titleB}
            />
          }
          sidebar={
            <>
              <StorefrontShopCategories categories={asList(v.categories)} label={v.t?.cats} />
              {v.filterCapabilities?.stock && (
                <StorefrontShopSidebarFilters
                  occasion={
                    v.filterCapabilities.occasions && {
                      label: v.t?.occasion,
                      options: asList(v.occasionOptions)
                    }
                  }
                  date={
                    v.filterCapabilities.dates && {
                      label: v.t?.deliverOn,
                      hint: v.t?.dateHint,
                      value: v.date,
                      options: v.dateOptions,
                      onChange: v.setDate
                    }
                  }
                  price={
                    v.filterCapabilities.price && {
                      label: v.migration?.price,
                      min: 0,
                      max: v.priceMax,
                      step: v.priceStep,
                      value: v.price,
                      onChange: v.setPrice,
                      formatValue: v.formatPrice,
                      labels: v.priceLabels
                    }
                  }
                  stock={{label: v.migration?.stock, checked: v.inStock, onChange: v.setStock}}
                />
              )}
            </>
          }
          categories={
            <StorefrontShopCategories
              categories={asList(v.categories)}
              label={v.t?.cats}
              compact={true}
            />
          }
          results={
            <>
              <StorefrontShopToolbar
                labels={{
                  filters: v.filtersLabel,
                  quickFilters: v.t?.quickFilters,
                  count: v.countLabel
                }}
                sort={{
                  label: v.t?.sort,
                  value: v.sort,
                  options: v.sortOptions,
                  onChange: v.setSort
                }}
                activeFilters={asList(v.activeFilters)}
                quickFilters={asList(v.chips)}
                onOpenFilters={v.openFilters}
                onClearFilters={v.clearFilters}
                onQuickFilterFocus={event => {
                  const target = /** @type {HTMLElement} */ (event.target);
                  if (target !== event.currentTarget)
                    target.scrollIntoView({block: 'nearest', inline: 'nearest'});
                }}
              />
              <StorefrontShopResults
                products={asList(v.items)}
                frame={v.frame}
                hasItems={v.hasItems}
                showPaging={v.showPaging}
                paging={v.paging}
                feedback={{
                  loading: v.loading,
                  failed: v.failed,
                  empty: v.noItems,
                  onRetry: v.retry,
                  onClear: v.clear
                }}
                labels={{
                  loading: v.migration?.loading,
                  failed: v.migration?.failed,
                  retry: v.migration?.retry,
                  photo: v.t?.photo,
                  save: v.t?.save,
                  emptyTitle: v.t?.emptyA,
                  emptyAccent: v.t?.emptyB,
                  emptyBody: v.t?.emptyP,
                  clear: v.t?.clear
                }}
              />
              {v.windowPaging && <CatalogPaging {...v.windowPaging} settings={v.localeSettings} />}
            </>
          }
          filters={
            v.filterCapabilities?.stock && (
              <StorefrontShopFilterDialog
                open={v.filterOpen}
                onClose={v.closeFilters}
                onClear={v.clearFilters}
                labels={{title: v.migration?.filters, show: v.showResults, clear: v.t?.clear}}
                occasion={
                  v.filterCapabilities.occasions && {
                    label: v.t?.occasion,
                    options: asList(v.occasionOptions)
                  }
                }
                date={
                  v.filterCapabilities.dates && {
                    label: v.t?.deliverOn,
                    hint: v.t?.dateHint,
                    value: v.date,
                    options: v.dateOptions,
                    onChange: v.setDate
                  }
                }
                price={
                  v.filterCapabilities.price && {
                    label: v.migration?.price,
                    min: 0,
                    max: v.priceMax,
                    step: v.priceStep,
                    value: v.price,
                    onChange: v.setPrice,
                    formatValue: v.formatPrice,
                    labels: v.priceLabels
                  }
                }
                stock={{label: v.migration?.stock, checked: v.inStock, onChange: v.setStock}}
              />
            )
          }
        />
      }
      sticky={<></>}
    />
  );
}
