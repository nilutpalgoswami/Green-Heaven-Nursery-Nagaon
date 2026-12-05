export interface StoreBannerConfig {
  announcementText: string;
  promoTitle: string;
  promoSubtitle: string;
  promoCtaLabel: string;
  promoCtaLink: string;
}

export const STORE_CONFIG = {
  brandName: 'Green Heaven Nursery',
  shortName: 'Green Heaven',
  merchantUpiId: '9954277057@okbizaxis',
  merchantPayeeName: 'Green Heaven Nursery',
  merchantDisplayName: 'Green Heaven Nursery (+91 99542 77057)',
  merchantCategoryCode: '5261',
  merchantAid: 'uGICAgMD-5quRBw',
  merchantTr: 'BCR2DN4TY3GITPZ4',
  exactOfficialQrPayload:
    'upi://pay?pa=9954277057@okbizaxis&pn=Green%20Heaven%20Nursery&mc=5261&aid=uGICAgMD-5quRBw&ver=01&mode=01&tr=BCR2DN4TY3GITPZ4',
  merchantPhone: '9954277057',
  merchantPhoneFormatted: '+91 99542 77057',
  whatsappUrl: 'https://wa.me/message/6OH3USK7QAHVD1',
  meeshoUrl: 'https://www.meesho.com/GreenHeavenNurseryNagaon?_ms=3.0.2',
  mapsUrl: 'https://share.google/nTimWWfVD9Kd9ASj5',
  instagramUrl: 'https://www.instagram.com/green.heaven_nursery',
  address: 'Kawaimari, Haibargaon, Nagaon, Assam 782002',
  addressPlaceholder: '[ADD NURSERY STREET ADDRESS] — Kawaimari, Haibargaon, Nagaon, Assam 782002',
  timings: 'Open daily 8:00 AM – 6:30 PM',
  supportedUpiApps: ['Google Pay (GPay)', 'PhonePe', 'Paytm', 'BHIM UPI', 'Amazon Pay'],
  staticQrPath: '/assets/payments/gpay-qr.png',
  LOCAL_DELIVERY_PINCODES: 'All India',
  SHIPPING_RULES: {
    freeDeliveryThreshold: 600,
    localDeliveryFee: 40,
    panIndiaCourierFee: 80,
    shippingFeePlaceholder: '[CONFIGURE SHIPPING FEE]',
  },
  defaultBanners: {
    announcementText:
      'Verified UPI: 9954277057@okbizaxis · Breathable live-plant packaging · Free local delivery above ₹600',
    promoTitle: 'Bulk Nursery Orders, Landscaping & Gifting Collections',
    promoSubtitle:
      'Looking for corporate plant gifting, orchard saplings, or home garden setup in Nagaon & across India? Connect directly with our nursery team.',
    promoCtaLabel: 'Explore Curated Collections',
    promoCtaLink: '/search?tag=gifting',
  } satisfies StoreBannerConfig,
};

export const SHOP = {
  name: STORE_CONFIG.brandName,
  short: STORE_CONFIG.shortName,
  phone: STORE_CONFIG.merchantPhone,
  phoneFormatted: STORE_CONFIG.merchantPhoneFormatted,
  whatsappUrl: STORE_CONFIG.whatsappUrl,
  meeshoUrl: STORE_CONFIG.meeshoUrl,
  mapsUrl: STORE_CONFIG.mapsUrl,
  address: STORE_CONFIG.address,
  timings: STORE_CONFIG.timings,
  instagramUrl: STORE_CONFIG.instagramUrl,
};

export const UPI_VPA: string = '9954277057@okbizaxis';

/**
 * Builds the exact verified Google Pay for Business URI decoded from the official merchant QR.
 * Note: For mobile browser redirects (`includeAmount = false`), omitting unsigned `am=` prevents
 * NPCI / Google Pay / PhonePe from throwing "Payment failed / security limit exceeded" on web intent links.
 * For QR code scanning (`includeAmount = true`), `am=` pre-fills the exact order total when scanned.
 */
export function buildVerifiedUpiUri(amount?: number, includeAmount = false): string {
  const base = `upi://pay?pa=${STORE_CONFIG.merchantUpiId}&pn=${encodeURIComponent(
    STORE_CONFIG.merchantPayeeName
  )}&mc=${STORE_CONFIG.merchantCategoryCode}&aid=${STORE_CONFIG.merchantAid}&ver=01&mode=01&tr=${
    STORE_CONFIG.merchantTr
  }`;
  if (includeAmount && amount && amount > 0) {
    return `${base}&am=${amount.toFixed(2)}&cu=INR`;
  }
  return base;
}

/**
 * Builds an Android intent:// deep link for a specific UPI app package using the verified merchant QR payload.
 */
export function buildAndroidUpiIntent(packageName: string): string {
  const params = `pa=${UPI_VPA}&pn=${encodeURIComponent(
    STORE_CONFIG.merchantPayeeName
  )}&mc=${STORE_CONFIG.merchantCategoryCode}&aid=${STORE_CONFIG.merchantAid}&ver=01&mode=01&tr=${
    STORE_CONFIG.merchantTr
  }`;
  return `intent://pay?${params}#Intent;scheme=upi;package=${packageName};end`;
}

export const SELLER_PASSCODE: string =
  (import.meta.env?.VITE_SELLER_PASSCODE as string | undefined)?.trim() || 'greenheaven';

export const FREE_DELIVERY_ABOVE = STORE_CONFIG.SHIPPING_RULES.freeDeliveryThreshold;
export const LOCAL_DELIVERY_FEE = STORE_CONFIG.SHIPPING_RULES.localDeliveryFee;
export const COURIER_FEE = STORE_CONFIG.SHIPPING_RULES.panIndiaCourierFee;
export const MAX_QTY_PER_ITEM = 10;

