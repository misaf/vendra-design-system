// Feature source paths shared by static checks and the page test harness.
import fs from 'node:fs';
import path from 'node:path';

const templates = path.resolve(import.meta.dirname, '..');

export const routeFolders = {
  account: 'src/storefront/customer/account',
  cart: 'src/storefront/cart/bag',
  catalog: 'src/storefront/catalog/shop',
  checkout: 'src/storefront/checkout/order-checkout',
  contact: 'src/storefront/content/contact',
  counter: 'src/storefront/presentation',
  error: 'src/storefront/shell/error',
  faq: 'src/storefront/content/faq',
  home: 'src/storefront/catalog/home',
  journal: 'src/storefront/content/journal',
  notfound: 'src/storefront/shell/not-found',
  policy: 'src/storefront/content/policy',
  post: 'src/storefront/content/journal/post',
  product: 'src/storefront/catalog/product',
  saved: 'src/storefront/customer/saved',
  search: 'src/storefront/catalog/search',
  signin: 'src/storefront/customer/sign-in',
  tracking: 'src/storefront/orders/tracking',
  weddings: 'src/storefront/content/weddings'
};

export function featureFiles(name) {
  if (name === 'site') {
    return {hook: 'useStorefrontSession', logic: 'useStorefrontSession.js'};
  }
  const slug = name;
  const title =
    {
      cart: 'Bag',
      catalog: 'Shop',
      counter: 'Presentation',
      notfound: 'NotFound',
      signin: 'SignIn',
      tracking: 'Track'
    }[slug] || slug[0].toUpperCase() + slug.slice(1);
  const hook = 'use' + title;
  const source = stem =>
    ['.tsx', '.jsx']
      .map(ext => stem + ext)
      .find(file => fs.existsSync(path.join(templates, routeFolders[name], file))) ?? stem + '.tsx';
  return {
    hook,
    logic: hook + '.js',
    view: source(title + 'View'),
    screen: source(title + 'Screen')
  };
}
