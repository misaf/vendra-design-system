'use client';
import React from 'react';
import {useStorefrontPageProps} from '../../session/page-context';
import {CatalogNotice} from '../CatalogNotice.jsx';
import {productComposition} from './product-composition.ts';
import {usePublicProduct} from './usePublicProduct.js';
import {useProduct} from './useProduct.js';
import {View} from './ProductView.jsx';

/** @param {{model?: import('./product-contract.ts').ProductModel, product?: import('../product-api').StorefrontApiProduct, details?: Omit<import('./product-contract.ts').ProductDetailsData, 'price'>, [key: string]: any}} props */
export default function StorefrontProduct({
  model = undefined,
  product = undefined,
  details = undefined,
  ...previewProps
}) {
  const pageProps = useStorefrontPageProps(previewProps);
  const composition = productComposition(model, product, details, pageProps.live);
  if (composition.kind === 'public')
    return (
      <PublicProduct
        key={composition.model.product.id}
        props={pageProps}
        model={composition.model}
      />
    );
  if (composition.kind === 'sample')
    return (
      <DemoProduct
        props={{...pageProps, product: composition.product, details: composition.details}}
      />
    );
  return <CatalogNotice />;
}
function PublicProduct({props, model}) {
  return <View v={{...props, ...usePublicProduct(props, model)}} />;
}
function DemoProduct({props}) {
  return <View v={{...props, ...useProduct(props)}} />;
}
