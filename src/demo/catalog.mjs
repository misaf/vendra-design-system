import {VF_PRODUCTS, vfFindProduct} from '../storefront/catalog/catalog.js';
import {vfLocalize} from '../storefront/store/store-config.js';
import {VF_API_PRODUCTS} from '../storefront/catalog/sample-catalog.js';

/** @typedef {import('../storefront/catalog/product/components/StorefrontProductHeading/ProductDetails').ProductLocale} ProductLocale */
/** @typedef {import('../storefront/catalog/product/components/StorefrontProductHeading/ProductDetails').ProductDetailsData} ProductDetailsData */

const descriptions = new Map(VF_API_PRODUCTS.map(({token, description}) => [token, description]));

export function demoProductCodes() {
  return VF_PRODUCTS.map(({id}) => id);
}

/** @param {string} code
 * @param {ProductLocale} locale
 * @param {import('../storefront/store/locale-settings.js').StorefrontLocaleSettings} [settings]
 */
export function readDemoProduct(code, locale, settings) {
  const product = vfFindProduct(code);
  if (!product) return null;
  const entries = Object.fromEntries(
    Object.entries(descriptions.get(product.id) || {}).map(([locale, text]) => [
      locale,
      {locale, paragraphs: [text]}
    ])
  );
  const description = vfLocalize(entries, locale, settings);
  /** @type {Omit<ProductDetailsData, 'price'>} */
  const details = {
    name: product.id,
    description: description || null
  };
  return {product, details};
}
