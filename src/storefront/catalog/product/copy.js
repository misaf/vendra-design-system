// Bilingual product copy. Edit here, then run npm run build.
// Formatting helpers keep delivery fees and tenant-specific store details current.
import {VF_ZONES} from '../../delivery/delivery-zones.js';
import {vfDeliveryCutoff, vfDeliveryHint} from '../../delivery/delivery-copy.js';
import {vfPlural, vfLocalize, vfCopyLanguage} from '../../store/store-config.js';
import {vfProductImage, vfProductImages} from '../catalog.js';
import {VF_CATEGORY_COPY} from '../categories.js';
import {vfShellCopy} from '../../shell/shell.js';
import {vfRouteUrl} from '../../shell/routing.js';
import {vfBreadcrumbData, vfOfferPrice, vfProductData} from '../../shell/structured-data.js';

export function vfProductHead(product, L, description, settings) {
  const url = vfRouteUrl({lang: L, view: 'product', id: product.id});
  const photo = vfProductImage(product, L);
  return {
    image: {src: photo.src, alt: photo.alt, width: photo.width, height: photo.height},
    description,
    type: 'product',
    price: vfOfferPrice(product.price),
    structuredData: [
      vfProductData({
        product,
        lang: L,
        localeSettings: settings,
        url,
        images: vfProductImages(product, L).map(image => image.src),
        description,
        category: vfLocalize(VF_CATEGORY_COPY, L, settings)[product.cat]
      }),
      vfBreadcrumbData([
        {name: vfShellCopy(L, settings).shop, url: vfRouteUrl({lang: L, view: 'shop'})},
        {
          name: vfLocalize(VF_CATEGORY_COPY, L, settings)[product.cat],
          url: vfRouteUrl({lang: L, view: 'shop', cat: product.cat})
        },
        {name: product.id, url}
      ])
    ]
  };
}

export function vfCopy(S) {
  const m = S.m;
  const copy = {
    en: {
      stockInBag: 'Stock already in bag',
      crumbs: 'Breadcrumb',
      cat: 'Flower boxes',
      photo: 'Product photo',
      badge: 'New',
      sub: 'Roses · lisianthus · satin',
      desc: 'Ivory garden roses and lisianthus in a linen-wrapped box, tied with satin. We write every card by hand.',
      size: 'Size',
      extras: 'Add a little more',
      recentEb: 'Still deciding?',
      saveDesign: 'Save this design',
      recentA: 'Recently',
      recentB: 'viewed.',
      recentCount: count => S.n(count) + vfPlural(count, {one: ' design', other: ' designs'}),
      recentPrev: 'Previous recently viewed products',
      recentNext: 'More recently viewed products',
      ship:
        'Same-day delivery in Karaj if you order by ' + vfDeliveryCutoff(VF_ZONES[0], false) + '.',
      decrease: 'Fewer',
      increase: 'More',
      quantity: 'Quantity',
      priceEach: 'Price per item',
      priceBeforeExtras: 'Per item, before extras',
      selectionTotal: count =>
        'Total · ' + S.n(count) + vfPlural(count, {one: ' item', other: ' items'}),
      totalDelivery: 'Delivery calculated at checkout.',
      totalWithExtras: 'Selected extras included. Delivery calculated at checkout.',
      add: 'Add to bag',
      added: 'Added to your bag',
      viewBag: 'View bag',
      checkout: 'View bag and check out',
      keepShopping: 'Keep shopping',
      bagSubtotal: 'Bag subtotal · {count} items',
      savedTitle: 'Saved to your list',
      unsavedTitle: 'Removed from your list',
      copyCode: 'Copy product code',
      askWa: 'Ask about this design on WhatsApp',
      waAsk: 'Hello, I have a question about the {kind} with code {code}.',
      codeCopied: 'Product code {code} copied',
      copyFailed: 'Couldn’t copy. The code is selected, so you can copy it yourself.',
      viewSaved: 'View saved',
      dismiss: 'Dismiss',
      photos: 'Product photos',
      fullScreen: 'View full screen',
      slide: (i, n) => 'Photo ' + i + ' of ' + n,
      care: 'Care',
      careT:
        'Trim the stems at an angle and change the water every two days. Keep away from direct sun and fruit.',
      del: 'Delivery',
      delT:
        'Karaj central ' +
        m(VF_ZONES[0].fee) +
        ', ' +
        vfDeliveryHint(VF_ZONES[0], false) +
        '. Tehran ' +
        m(VF_ZONES[3].fee) +
        ', ' +
        vfDeliveryHint(VF_ZONES[3], false) +
        '.',
      labels: {
        vendraFlowers: 'Vendra flowers',
        chooseYourDeliveryWindowAtCheckout: 'Choose your delivery window at checkout.',
        base: 'Base'
      }
    },
    fa: {
      stockInBag: 'موجودی در سبد شماست',
      crumbs: 'مسیر صفحه',
      cat: 'باکس گل',
      photo: 'عکس محصول',
      badge: 'جدید',
      sub: 'رز، لیسیانتوس، ساتن',
      desc: 'رز باغی عاجی و لیسیانتوس در باکسی با روکش کتان، بسته با روبان ساتن. همه کارت‌ها را با دست می‌نویسیم.',
      size: 'اندازه',
      extras: 'کمی بیشتر',
      recentEb: 'هنوز انتخاب نکرده‌اید؟',
      saveDesign: 'ذخیره این طرح',
      recentA: 'اخیراً',
      recentB: 'دیده‌اید.',
      recentCount: count => S.n(count) + ' طرح',
      recentPrev: 'محصولات دیده‌شده قبلی',
      recentNext: 'محصولات دیده‌شده بیشتر',
      ship: 'ارسال همان روز در کرج برای سفارش تا ساعت ' + vfDeliveryCutoff(VF_ZONES[0], true) + '.',
      decrease: 'کمتر',
      increase: 'بیشتر',
      quantity: 'تعداد',
      priceEach: 'قیمت هر عدد',
      priceBeforeExtras: 'هر عدد، بدون اقلام اضافه',
      selectionTotal: count => 'جمع ' + S.n(count) + ' عدد',
      totalDelivery: 'هزینه ارسال هنگام ثبت سفارش محاسبه می‌شود.',
      totalWithExtras: 'با اقلام اضافه انتخاب‌شده. هزینه ارسال هنگام ثبت سفارش محاسبه می‌شود.',
      add: 'افزودن به سبد',
      added: 'به سبد شما اضافه شد',
      viewBag: 'مشاهده سبد',
      checkout: 'مشاهده سبد و پرداخت',
      keepShopping: 'ادامه خرید',
      bagSubtotal: 'جمع سبد، {count} مورد',
      savedTitle: 'به فهرست شما اضافه شد',
      unsavedTitle: 'از فهرست شما حذف شد',
      copyCode: 'کپی کد محصول',
      askWa: 'پرسش درباره این طرح در واتس‌اپ',
      waAsk: 'سلام، درباره {kind} با کد {code} سؤال دارم.',
      codeCopied: 'کد محصول {code} کپی شد',
      copyFailed: 'کپی نشد. کد انتخاب شده است و می‌توانید خودتان کپی کنید.',
      viewSaved: 'مشاهده ذخیره‌ها',
      dismiss: 'بستن',
      photos: 'عکس‌های محصول',
      fullScreen: 'نمایش تمام‌صفحه',
      slide: (i, n) => 'عکس ' + S.n(i) + ' از ' + S.n(n),
      care: 'نگهداری',
      careT:
        'ساقه‌ها را مورب کوتاه کنید و هر دو روز آب را عوض کنید. دور از آفتاب مستقیم و میوه نگه دارید.',
      del: 'ارسال',
      delT:
        'مرکز کرج ' +
        m(VF_ZONES[0].fee) +
        '، ' +
        vfDeliveryHint(VF_ZONES[0], true) +
        '. تهران ' +
        m(VF_ZONES[3].fee) +
        '، ' +
        vfDeliveryHint(VF_ZONES[3], true) +
        '.',
      labels: {
        vendraFlowers: 'گل‌های وندرا',
        chooseYourDeliveryWindowAtCheckout: 'زمان ارسال هنگام ثبت سفارش انتخاب می‌شود.',
        base: 'پایه'
      }
    }
  };
  return vfLocalize(
    {
      ...copy,
      ar: {
        ...copy[vfCopyLanguage(S.lang, S.localeSettings)],
        stockInBag: 'الكمية المتوفرة في السلة',
        crumbs: 'مسار التنقل',
        photo: 'صورة المنتج',
        badge: 'جديد',
        size: 'الحجم',
        extras: 'إضافات',
        recentA: 'شاهدتها',
        recentB: 'مؤخرًا.',
        recentCount: count => S.n(count) + ' تنسيق',
        decrease: 'أقل',
        increase: 'أكثر',
        quantity: 'الكمية',
        priceEach: 'سعر القطعة',
        priceBeforeExtras: 'سعر القطعة قبل الإضافات',
        selectionTotal: count => 'المجموع · ' + S.n(count),
        totalDelivery: 'تُحسب رسوم التوصيل عند الدفع.',
        totalWithExtras: 'يشمل الإضافات المختارة. تُحسب رسوم التوصيل عند الدفع.',
        add: 'أضف إلى السلة',
        added: 'أضيف إلى سلتك',
        viewBag: 'عرض السلة',
        checkout: 'عرض السلة وإتمام الطلب',
        keepShopping: 'متابعة التسوق',
        bagSubtotal: 'المجموع الفرعي للسلة · {count}',
        saveDesign: 'احفظ هذا التنسيق',
        savedTitle: 'تم الحفظ في قائمتك',
        unsavedTitle: 'أزيل من قائمتك',
        copyCode: 'نسخ رمز المنتج',
        viewSaved: 'عرض المحفوظات',
        dismiss: 'إغلاق',
        care: 'العناية',
        careT: 'قصّ السيقان بزاوية وغيّر الماء كل يومين. أبعد الزهور عن الشمس المباشرة.',
        del: 'التوصيل',
        labels: {
          vendraFlowers: 'زهور فندرا',
          chooseYourDeliveryWindowAtCheckout: 'اختر موعد التوصيل عند إتمام الطلب.',
          base: 'أساسي'
        }
      }
    },
    S.lang,
    S.localeSettings
  );
}
