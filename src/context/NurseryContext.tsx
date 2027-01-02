import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CartItem,
  CustomerUser,
  NewOrderInput,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PlaceOrderResult,
  Product,
  StoredCartLine,
} from '../types/nursery';
import { CORE_NURSERY_PRODUCTS, INITIAL_PRODUCTS, INITIAL_ORDERS } from '../data/initialCatalog';
import { INDOOR_PLANTS_CATALOG } from '../data/plants';
import { getResolvedPlantImageUrl } from '../components/PlantImage';
import { navigate, useRoute } from '../lib/router';
import {
  COURIER_FEE,
  FREE_DELIVERY_ABOVE,
  LOCAL_DELIVERY_FEE,
  MAX_QTY_PER_ITEM,
  SELLER_PASSCODE,
  STORE_CONFIG,
  StoreBannerConfig,
} from '../config/storeConfig';
import { isValidPhone } from '../lib/format';
import {
  auth,
  db,
  googleProvider,
  signInWithPopup,
  firebaseSignOut,
  onAuthStateChanged,
  doc,
  getDocFromServer,
  collection,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  Timestamp,
  testConnection,
  handleFirestoreError,
  OperationType,
  User,
} from '../lib/firebase';

export interface Toast {
  id: number;
  message: string;
  actionLabel?: string;
  actionTo?: string;
}

export interface OrderPaymentPatch {
  paymentMethod?: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  pincode?: string;
  upiRefNumber?: string;
  note?: string;
  clearCartLines?: StoredCartLine[];
}

export const deliveryFeeFor = (type: Order['deliveryType'], subtotal: number) =>
  type === 'Nursery Pickup (Kawaimari)'
    ? 0
    : type === 'Local Delivery (Nagaon)'
    ? subtotal >= FREE_DELIVERY_ABOVE
      ? 0
      : LOCAL_DELIVERY_FEE
    : COURIER_FEE;

export interface NurseryContextType {
  mode: 'storefront' | 'seller';
  setMode: (mode: 'storefront' | 'seller') => void;

  // Seller access (Firebase Google Auth + Passcode Gate)
  isSellerAuthed: boolean;
  firebaseUser: User | null;
  isAuthReady: boolean;
  sellerLogin: (passcode: string) => boolean;
  sellerLoginWithGoogle: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  sellerLogout: () => Promise<void>;

  // Customer Account (persisted locally + optional Firebase Google Auth)
  customerUser: CustomerUser | null;
  customerLogin: (user: CustomerUser) => void;
  customerGoogleSignIn: () => Promise<{ ok: boolean; name?: string; email?: string; error?: string }>;
  customerLogout: () => void;
  isAuthModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;

  // Catalog (Public published products vs Complete Seller catalog)
  products: Product[];
  allSellerProducts: Product[];
  isCatalogLoading: boolean;
  isCloudSynced: boolean;
  getProduct: (id: string) => Product | undefined;
  addProduct: (p: Omit<Product, 'id' | 'rating' | 'reviewsCount'>) => Promise<boolean>;
  updateProduct: (id: string, patch: Partial<Product>) => Promise<boolean>;
  updateProductStock: (id: string, delta: number) => Promise<void>;
  updateProductPrice: (id: string, newPrice: number) => Promise<void>;
  toggleProductStatus: (id: string) => Promise<void>;
  toggleProductAvailability: (id: string) => Promise<void>;
  toggleProductFeatured: (id: string) => Promise<void>;
  deleteProduct: (id: string) => Promise<boolean>;
  seedInitialCatalogToCloud: () => Promise<void>;

  // Cart (derived fresh from catalog)
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number, openDrawer?: boolean) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartMrpTotal: number;
  cartItemCount: number;
  cartHasOnlyServices: boolean;
  isCartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;

  // Wishlist
  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;

  // Recently Viewed & Recent Searches
  recentlyViewedIds: string[];
  recordProductView: (productId: string) => void;
  recentSearches: string[];
  addRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;

  // Editable Store Banners (Admin Banner Management)
  bannerConfig: StoreBannerConfig;
  updateBannerConfig: (patch: Partial<StoreBannerConfig>) => void;

  // Orders
  orders: Order[];
  placeOrder: (input: NewOrderInput) => Promise<PlaceOrderResult>;
  upsertServerOrder: (order: Order) => void;
  updateOrderPayment: (orderId: string, patch: OrderPaymentPatch) => Promise<void>;
  acceptOrder: (orderId: string) => void;
  cancelOrder: (orderId: string, reason?: string, by?: 'customer' | 'seller') => void;
  markOrderShipped: (orderId: string, trackingNumber?: string) => void;
  markOrderDelivered: (orderId: string) => void;
  myOrderIds: string[];

  // Toasts
  toasts: Toast[];
  pushToast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: number) => void;

  // Counts & Stats
  pendingOrdersCount: number;
  readyToShipCount: number;
  shippedCount: number;
  deliveredCount: number;
  cancelledCount: number;
  paidOrdersCount: number;
  totalSales: number;
  activeOrdersCount: number;

  resetToDefaults: () => Promise<void>;
  loadDemoOrders: () => void;
}

const Ctx = createContext<NurseryContextType | undefined>(undefined);

const K_ORDERS = 'ghn_orders_v3';
const K_CART = 'ghn_cart_v3';
const K_MINE = 'ghn_my_orders_v3';
const K_SELLER = 'ghn_seller_session';
const K_WISHLIST = 'ghn_wishlist_v1';
const K_RECENT_VIEWS = 'ghn_recent_views_v1';
const K_RECENT_SEARCH = 'ghn_recent_search_v1';
const K_CUSTOMER = 'ghn_customer_user_v1';
const ADMIN_EMAIL = 'abhiraj48411@gmail.com';
const K_BANNERS = 'ghn_banners_v2';

function load<T>(key: string, fallback: T, storage: Storage = localStorage): T {
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown, storage: Storage = localStorage) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('Could not save', key, e);
  }
}

const CORE_PRODUCT_IDS = new Set(CORE_NURSERY_PRODUCTS.map((p) => p.id));
const INDOOR_CATALOG_IDS = new Set(INDOOR_PLANTS_CATALOG.map((p) => p.id));
const BASE_PRODUCT_MAP = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));

function normalizeProductFromDoc(raw: Record<string, unknown>, docId: string): Product {
  const base = BASE_PRODUCT_MAP.get(docId);
  const createdAtVal =
    raw.createdAt instanceof Timestamp
      ? raw.createdAt.toDate().toISOString()
      : typeof raw.createdAt === 'string'
      ? raw.createdAt
      : undefined;
  const updatedAtVal =
    raw.updatedAt instanceof Timestamp
      ? raw.updatedAt.toDate().toISOString()
      : typeof raw.updatedAt === 'string'
      ? raw.updatedAt
      : undefined;

  const rawImages = Array.isArray(raw.images)
    ? (raw.images.filter(
        (x) => typeof x === 'string' && x.length > 0 && !x.startsWith('/images/plants/')
      ) as string[])
    : typeof raw.image === 'string' && raw.image && !raw.image.startsWith('/images/plants/')
    ? [raw.image]
    : base?.customImage
    ? [base.customImage]
    : [];

  const imagesArr = rawImages.length > 0 ? rawImages : base?.customImage ? [base.customImage] : [];

  const primaryImg =
    typeof raw.image === 'string' && raw.image && !raw.image.startsWith('/images/plants/')
      ? raw.image
      : imagesArr[0] || base?.customImage || '';

  const stockNum = typeof raw.stock === 'number' ? raw.stock : base?.stock ?? 0;
  const isAvailableBool =
    typeof raw.isAvailable === 'boolean' ? raw.isAvailable : stockNum > 0;

  return {
    id: docId,
    name: typeof raw.name === 'string' ? raw.name : base?.name ?? 'Nursery Plant',
    category: (raw.category as Product['category']) || base?.category || 'Indoor Plants',
    subCategory: base?.subCategory,
    price: typeof raw.price === 'number' ? raw.price : base?.price ?? 250,
    originalPrice:
      typeof raw.originalPrice === 'number' && raw.originalPrice > ( Number(raw.price) || 0)
        ? raw.originalPrice
        : undefined,
    stock: isAvailableBool ? stockNum : 0,
    image: primaryImg,
    customImage: primaryImg || base?.customImage || '',
    botanicalQuery: base?.botanicalQuery,
    images: imagesArr,
    description:
      typeof raw.description === 'string' ? raw.description : base?.description ?? '',
    careLevel: (raw.careLevel as Product['careLevel']) || base?.careLevel || 'Easy',
    sunlight: typeof raw.sunlight === 'string' ? raw.sunlight : base?.sunlight ?? 'Bright Indirect Light',
    watering: base?.watering,
    wateringGuide:
      typeof raw.wateringGuide === 'string' ? raw.wateringGuide : base?.wateringGuide,
    packSize: base?.packSize,
    potSize: typeof raw.potSize === 'string' ? raw.potSize : base?.potSize,
    careTip: base?.careTip,
    petFriendly: base?.petFriendly,
    whatsappOrderText: base?.whatsappOrderText,
    badge: typeof raw.badge === 'string' ? raw.badge : base?.badge,
    rating: typeof raw.rating === 'number' ? raw.rating : base?.rating ?? 0,
    reviewsCount: typeof raw.reviewsCount === 'number' ? raw.reviewsCount : base?.reviewsCount ?? 0,
    isSeasonal: typeof raw.isSeasonal === 'boolean' ? raw.isSeasonal : base?.isSeasonal,
    isBestseller: typeof raw.isBestseller === 'boolean' ? raw.isBestseller : base?.isBestseller,
    isNewArrival: typeof raw.isNewArrival === 'boolean' ? raw.isNewArrival : base?.isNewArrival,
    isTrending: typeof raw.isTrending === 'boolean' ? raw.isTrending : base?.isTrending,
    isService: typeof raw.isService === 'boolean' ? raw.isService : base?.isService,
    spaceTags: base?.spaceTags ?? ['beginner-friendly'],
    isAvailable: isAvailableBool,
    isFeatured:
      typeof raw.isFeatured === 'boolean'
        ? raw.isFeatured
        : Boolean(base?.isBestseller || base?.isSeasonal),
    status: raw.status === 'draft' ? 'draft' : 'published',
    authorId: typeof raw.authorId === 'string' ? raw.authorId : undefined,
    createdAt: createdAtVal,
    updatedAt: updatedAtVal,
  };
}

/**
 * Builds a clean Firestore document payload that strictly satisfies `isValidProduct`
 * in `firestore.rules` (no undefined fields, only allowed keys, valid lengths and types).
 */
function buildFirestoreProductDoc(
  p: Partial<Product> & { id: string; name: string; category: Product['category']; price: number; image: string },
  authorId: string,
  existingCreatedAt?: unknown
): Record<string, unknown> {
  const cleanPrice = Math.max(1, Math.min(1000000, Math.round(Number(p.price) || 1)));
  const cleanStock = Math.max(0, Math.min(100000, Math.round(Number(p.stock) ?? 10)));
  const primaryImage = (p.image || (p.images && p.images[0]) || '/images/monstera.jpg').slice(0, 449000);
  const gallery = (p.images && p.images.length > 0 ? p.images : [primaryImage])
    .filter((img) => typeof img === 'string' && img.length > 0 && img.length <= 450000)
    .slice(0, 5);
  if (gallery.length === 0) {
    gallery.push(primaryImage);
  }

  const payload: Record<string, unknown> = {
    id: p.id,
    name: (p.name || 'Nursery Plant').trim().slice(0, 160),
    category: p.category || 'Indoor Plants',
    description: (
      p.description ||
      `${p.name} raised and acclimatized at Green Heaven Nursery, Kawaimari, Nagaon.`
    )
      .trim()
      .slice(0, 2000),
    price: cleanPrice,
    stock: cleanStock,
    isAvailable: typeof p.isAvailable === 'boolean' ? p.isAvailable : cleanStock > 0,
    isFeatured: typeof p.isFeatured === 'boolean' ? p.isFeatured : Boolean(p.isBestseller || p.isSeasonal),
    status: p.status === 'draft' ? 'draft' : 'published',
    image: gallery[0],
    images: gallery,
    careLevel:
      p.careLevel && ['Easy', 'Moderate', 'Low Maintenance'].includes(p.careLevel)
        ? p.careLevel
        : 'Easy',
    sunlight: (p.sunlight || 'Bright Indirect Light').trim().slice(0, 120),
    rating: typeof p.rating === 'number' ? Math.max(0, Math.min(5, p.rating)) : 0,
    reviewsCount: typeof p.reviewsCount === 'number' ? Math.max(0, Math.round(p.reviewsCount)) : 0,
    authorId,
    createdAt: existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (typeof p.originalPrice === 'number' && p.originalPrice >= cleanPrice && p.originalPrice <= 1000000) {
    payload.originalPrice = Math.round(p.originalPrice);
  }
  if (typeof p.wateringGuide === 'string' && p.wateringGuide.trim().length > 0) {
    payload.wateringGuide = p.wateringGuide.trim().slice(0, 240);
  }
  if (typeof p.potSize === 'string' && p.potSize.trim().length > 0) {
    payload.potSize = p.potSize.trim().slice(0, 120);
  }
  if (typeof p.badge === 'string' && p.badge.trim().length > 0) {
    payload.badge = p.badge.trim().slice(0, 60);
  }
  if (typeof p.isSeasonal === 'boolean') payload.isSeasonal = p.isSeasonal;
  if (typeof p.isBestseller === 'boolean') payload.isBestseller = p.isBestseller;
  if (typeof p.isNewArrival === 'boolean') payload.isNewArrival = p.isNewArrival;
  if (typeof p.isTrending === 'boolean') payload.isTrending = p.isTrending;
  if (typeof p.isService === 'boolean') payload.isService = p.isService;

  return payload;
}

function serializeOrderItemsSummary(items: OrderItem[]): string {
  try {
    const compact = items.map((i) => ({
      productId: i.productId,
      name: i.name.slice(0, 80),
      quantity: i.quantity,
      price: i.price,
      image: i.image && i.image.length <= 160 ? i.image : '/images/monstera.jpg',
    }));
    const json = JSON.stringify(compact);
    if (json.length <= 1950) return json;
  } catch {
    // Fallback to plain summary
  }
  return items
    .map((i) => `${i.name} x${i.quantity} (₹${i.price})`)
    .join(', ')
    .slice(0, 1950);
}

function parseOrderItemsFromDoc(
  raw: Record<string, unknown>,
  fallbackProducts: Map<string, Product>
): OrderItem[] {
  const summary = typeof raw.itemsSummary === 'string' ? raw.itemsSummary.trim() : '';
  const primaryImg =
    typeof raw.primaryItemImage === 'string' && raw.primaryItemImage
      ? raw.primaryItemImage
      : '/images/monstera.jpg';
  const primaryName =
    typeof raw.primaryItemName === 'string' && raw.primaryItemName
      ? raw.primaryItemName
      : 'Nursery Plant';

  if (summary.startsWith('[')) {
    try {
      const parsed = JSON.parse(summary) as Array<Partial<OrderItem>>;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((it, idx) => {
          const prod = it.productId ? fallbackProducts.get(it.productId) : undefined;
          return {
            productId: typeof it.productId === 'string' ? it.productId : `prod-${idx}`,
            name: typeof it.name === 'string' ? it.name : prod?.name || primaryName,
            quantity: typeof it.quantity === 'number' && it.quantity > 0 ? it.quantity : 1,
            price: typeof it.price === 'number' && it.price > 0 ? it.price : prod?.price || 250,
            image:
              idx === 0
                ? primaryImg
                : typeof it.image === 'string' && it.image
                ? it.image
                : prod?.image || primaryImg,
          };
        });
      }
    } catch {
      // Fall through
    }
  }

  const count = typeof raw.itemsCount === 'number' && raw.itemsCount > 0 ? raw.itemsCount : 1;
  const subtotal = typeof raw.subtotal === 'number' && raw.subtotal > 0 ? raw.subtotal : 250;
  return [
    {
      productId: 'prod-indoor-1',
      name: primaryName,
      quantity: count,
      price: Math.max(1, Math.round(subtotal / count)),
      image: primaryImg,
    },
  ];
}

function buildFirestoreOrderCreateDoc(order: Order, customerUid: string): Record<string, unknown> {
  const cleanSubtotal = Math.max(1, Math.round(order.subtotal));
  const cleanDelivery = Math.max(0, Math.round(order.deliveryFee));
  const cleanTotal = cleanSubtotal + cleanDelivery;
  const cleanAddress =
    order.customerAddress && order.customerAddress.trim().length >= 5
      ? order.customerAddress.trim().slice(0, 500)
      : 'Nursery Pickup - Kawaimari, Haibargaon, Nagaon';
  const primaryItem = order.items[0] || {
    productId: 'prod-indoor-1',
    name: 'Nursery Plant',
    quantity: 1,
    price: cleanSubtotal,
    image: '/images/monstera.jpg',
  };

  const payload: Record<string, unknown> = {
    id: order.id,
    customerId: customerUid,
    customerName: order.customerName.trim().slice(0, 120),
    customerPhone: order.customerPhone.replace(/\D/g, '').slice(-10),
    customerAddress: cleanAddress,
    itemsSummary: serializeOrderItemsSummary(order.items),
    itemsCount: Math.max(
      1,
      Math.min(
        1000,
        order.items.reduce((s, i) => s + i.quantity, 0)
      )
    ),
    primaryItemName: (primaryItem.name || 'Nursery Plant').slice(0, 160),
    primaryItemImage: (primaryItem.image || '/images/monstera.jpg').slice(0, 449000),
    subtotal: cleanSubtotal,
    deliveryFee: cleanDelivery,
    total: cleanTotal,
    deliveryType: order.deliveryType,
    paymentMethod: order.paymentMethod === 'RAZORPAY' ? 'RAZORPAY' : 'UPI',
    paymentStatus: order.paymentStatus || 'PENDING',
    status: 'Pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (order.pincode && order.pincode.trim().length > 0) {
    payload.pincode = order.pincode.trim().slice(0, 10);
  }
  if (order.razorpayOrderId && order.razorpayOrderId.trim().length > 0) {
    payload.razorpayOrderId = order.razorpayOrderId.trim().slice(0, 80);
  }
  if (order.razorpayPaymentId && order.razorpayPaymentId.trim().length > 0) {
    payload.razorpayPaymentId = order.razorpayPaymentId.trim().slice(0, 80);
  }
  if (order.razorpaySignature && order.razorpaySignature.trim().length > 0) {
    payload.razorpaySignature = order.razorpaySignature.trim().slice(0, 160);
  }
  if (order.upiRefNumber && order.upiRefNumber.trim().length > 0) {
    payload.upiRefNumber = order.upiRefNumber.trim().slice(0, 60);
  }
  if (order.notes && order.notes.trim().length > 0) {
    payload.notes = order.notes.trim().slice(0, 500);
  }

  return payload;
}

function normalizeOrderFromDoc(
  raw: Record<string, unknown>,
  docId: string,
  fallbackProducts: Map<string, Product>
): Order {
  const createdAtIso =
    raw.createdAt instanceof Timestamp
      ? raw.createdAt.toDate().toISOString()
      : typeof raw.createdAt === 'string'
      ? raw.createdAt
      : new Date().toISOString();

  const items = parseOrderItemsFromDoc(raw, fallbackProducts);
  const subtotal = typeof raw.subtotal === 'number' ? raw.subtotal : 250;
  const deliveryFee = typeof raw.deliveryFee === 'number' ? raw.deliveryFee : 0;
  const status = (raw.status as OrderStatus) || 'Pending';
  const paymentMethod: PaymentMethod = raw.paymentMethod === 'RAZORPAY' ? 'RAZORPAY' : 'UPI';
  const paymentStatus: PaymentStatus =
    raw.paymentStatus === 'PAID'
      ? 'PAID'
      : raw.paymentStatus === 'FAILED'
      ? 'FAILED'
      : 'PENDING';

  return {
    id: docId,
    date: createdAtIso,
    customerId: typeof raw.customerId === 'string' ? raw.customerId : undefined,
    customerName: typeof raw.customerName === 'string' ? raw.customerName : 'Customer',
    customerPhone: typeof raw.customerPhone === 'string' ? raw.customerPhone : '9864012345',
    customerAddress:
      typeof raw.customerAddress === 'string' ? raw.customerAddress : 'Nagaon, Assam',
    pincode: typeof raw.pincode === 'string' ? raw.pincode : undefined,
    items,
    subtotal,
    deliveryFee,
    total: typeof raw.total === 'number' ? raw.total : subtotal + deliveryFee,
    deliveryType:
      (raw.deliveryType as Order['deliveryType']) || 'Local Delivery (Nagaon)',
    paymentMethod,
    paymentStatus,
    razorpayOrderId:
      typeof raw.razorpayOrderId === 'string' ? raw.razorpayOrderId : undefined,
    razorpayPaymentId:
      typeof raw.razorpayPaymentId === 'string' ? raw.razorpayPaymentId : undefined,
    razorpaySignature:
      typeof raw.razorpaySignature === 'string' ? raw.razorpaySignature : undefined,
    upiRefNumber: typeof raw.upiRefNumber === 'string' ? raw.upiRefNumber : undefined,
    status,
    cancelReason: typeof raw.cancelReason === 'string' ? raw.cancelReason : undefined,
    cancelledBy:
      raw.cancelledBy === 'customer' || raw.cancelledBy === 'seller'
        ? raw.cancelledBy
        : undefined,
    trackingNumber:
      typeof raw.trackingNumber === 'string' ? raw.trackingNumber : undefined,
    notes: typeof raw.notes === 'string' ? raw.notes : undefined,
    timeline: [{ status, at: createdAtIso, note: `Payment status: ${paymentStatus}` }],
  };
}

const now = () => new Date().toISOString();

const NormalizedInitialProducts: Product[] = INITIAL_PRODUCTS.map((p) => ({
  ...p,
  images:
    p.images && p.images.length > 0
      ? p.images
      : p.customImage || p.image
      ? [p.customImage || p.image]
      : [],
  isAvailable: p.stock > 0,
  isFeatured: Boolean(p.isBestseller || p.isSeasonal),
  status: 'published',
}));

export const NurseryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const route = useRoute();
  const mode: 'storefront' | 'seller' = ['seller', 'admin'].includes(route.path[0] || '') ? 'seller' : 'storefront';
  const setMode = (m: 'storefront' | 'seller') => navigate(m === 'seller' ? '/seller' : '/');

  // Firebase Auth & Firestore Cloud Catalog State
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [passcodeVerified, setPasscodeVerified] = useState<boolean>(() =>
    load(K_SELLER, false, sessionStorage)
  );

  // Cloud products from Firestore
  const [cloudPublishedProducts, setCloudPublishedProducts] = useState<Product[] | null>(null);
  const [cloudAllSellerProducts, setCloudAllSellerProducts] = useState<Product[] | null>(null);
  const [rawProductDocMeta, setRawProductDocMeta] = useState<
    Map<string, { authorId: string; createdAt: unknown }>
  >(new Map());
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);
  const [isCloudSynced, setIsCloudSynced] = useState(false);
  const [adminAccessRevision, setAdminAccessRevision] = useState(0);

  const [orders, setOrders] = useState<Order[]>(() => {
    const loaded = load<Order[]>(K_ORDERS, INITIAL_ORDERS);
    return loaded.map((o) => ({
      ...o,
      paymentMethod: o.paymentMethod === 'RAZORPAY' ? 'RAZORPAY' : 'UPI',
      paymentStatus: o.paymentStatus || (o.upiRefNumber ? 'PAID' : 'PENDING'),
    }));
  });
  const [lines, setLines] = useState<StoredCartLine[]>(() => load(K_CART, []));
  const [myOrderIds, setMyOrderIds] = useState<string[]>(() => load(K_MINE, []));
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => load(K_WISHLIST, []));
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    load(K_RECENT_VIEWS, [])
  );
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    load(K_RECENT_SEARCH, ['Kaji Nemu', 'Monstera', 'Vermicompost', 'Areca Palm'])
  );
  const [customerUser, setCustomerUser] = useState<CustomerUser | null>(() =>
    load<CustomerUser | null>(K_CUSTOMER, null)
  );
  const [bannerConfig, setBannerConfig] = useState<StoreBannerConfig>(() =>
    load<StoreBannerConfig>(K_BANNERS, STORE_CONFIG.defaultBanners)
  );

  const [isCartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // The verified owner Google account is an admin immediately; other sellers retain the passcode gate.
  const isAdminAccount = Boolean(
    firebaseUser?.email?.trim().toLowerCase() === ADMIN_EMAIL && firebaseUser.emailVerified
  );
  const isSellerAuthed = Boolean(firebaseUser && (passcodeVerified || isAdminAccount));

  useEffect(() => save(K_ORDERS, orders), [orders]);
  useEffect(() => save(K_CART, lines), [lines]);
  useEffect(() => save(K_MINE, myOrderIds), [myOrderIds]);
  useEffect(() => save(K_WISHLIST, wishlistIds), [wishlistIds]);
  useEffect(() => save(K_RECENT_VIEWS, recentlyViewedIds), [recentlyViewedIds]);
  useEffect(() => save(K_RECENT_SEARCH, recentSearches), [recentSearches]);
  useEffect(() => save(K_CUSTOMER, customerUser), [customerUser]);
  useEffect(() => save(K_BANNERS, bannerConfig), [bannerConfig]);

  // 1. Test Firestore connectivity & subscribe to Firebase Auth
  useEffect(() => {
    testConnection();
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setIsAuthReady(true);
    });
    return () => unsubAuth();
  }, []);

  // Public storefront catalogue is served by the Admin-SDK API so first-load
  // auto-seeding does not depend on browser Firestore read rules or admin login.
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const loadPublicProducts = async () => {
      try {
        const response = await fetch('/api/products', {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Product API failed (HTTP ${response.status}).`);
        const result = await response.json() as { ok?: boolean; products?: Array<Record<string, unknown>> };
        if (!result.ok || !Array.isArray(result.products)) throw new Error('Product API returned an invalid catalogue.');
        const docs = result.products.map((item) => normalizeProductFromDoc(item, String(item.id || '')));
        docs.sort((a, b) => a.id.localeCompare(b.id));
        if (active) {
          setCloudPublishedProducts(docs);
          setIsCloudSynced(true);
          setIsCatalogLoading(false);
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('[Public catalogue]', error);
        if (active) {
          setCloudPublishedProducts([]);
          setIsCatalogLoading(false);
        }
      }
    };
    void loadPublicProducts();
    return () => { active = false; controller.abort(); };
  }, []);

  // 3. Real-time Seller Listener: Authenticated sellers see ALL products (both 'published' and 'draft')
  useEffect(() => {
    if (!isSellerAuthed || !firebaseUser) {
      setCloudAllSellerProducts(null);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'products'),
      (snapshot) => {
        const docs: Product[] = [];
        const metaMap = new Map<string, { authorId: string; createdAt: unknown }>();
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          metaMap.set(docSnap.id, {
            authorId: typeof data.authorId === 'string' ? data.authorId : firebaseUser.uid,
            createdAt: data.createdAt ?? serverTimestamp(),
          });
          docs.push(normalizeProductFromDoc(data, docSnap.id));
        });
        docs.sort((a, b) => {
          if (a.createdAt && b.createdAt && a.createdAt !== b.createdAt) {
            return b.createdAt.localeCompare(a.createdAt);
          }
          return a.id.localeCompare(b.id);
        });
        setRawProductDocMeta(metaMap);
        setCloudAllSellerProducts(docs);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'products (seller)');
      }
    );
    return () => unsub();
  }, [isSellerAuthed, firebaseUser, adminAccessRevision]);

  /**
   * Public products shown on storefront (`Home`, `Listing`, `Search`, `ProductPage`):
   */
  // The storefront is Firestore-authoritative. Never expose bundled demo products
  // while the cloud catalogue is empty/loading: checkout validates products/{id}.
  const products: Product[] = useMemo(() => {
    if (cloudAllSellerProducts !== null) {
      return cloudAllSellerProducts.filter((p) => p.status === 'published');
    }
    return cloudPublishedProducts ?? [];
  }, [cloudPublishedProducts, cloudAllSellerProducts]);

  /**
   * All products for the Seller Dashboard (includes both `published` and `draft` products):
   */
  const allSellerProducts: Product[] = useMemo(
    () => cloudAllSellerProducts ?? products,
    [cloudAllSellerProducts, products]
  );

  // 4. Real-time Firestore Orders Listener (for authenticated Sellers or signed-in Customers)
  useEffect(() => {
    if (!firebaseUser) return;

    const productLookup = new Map(allSellerProducts.map((p) => [p.id, p]));
    const ordersQuery = isSellerAuthed
      ? collection(db, 'orders')
      : query(collection(db, 'orders'), where('customerId', '==', firebaseUser.uid));

    const unsub = onSnapshot(
      ordersQuery,
      (snapshot) => {
        if (snapshot.empty) return;
        const cloudOrders: Order[] = [];
        snapshot.forEach((docSnap) => {
          cloudOrders.push(normalizeOrderFromDoc(docSnap.data(), docSnap.id, productLookup));
        });

        setOrders((prev) => {
          const byId = new Map<string, Order>();
          for (const existing of prev) {
            byId.set(existing.id, existing);
          }
          for (const cloudOrd of cloudOrders) {
            const localMatch = byId.get(cloudOrd.id);
            byId.set(cloudOrd.id, {
              ...cloudOrd,
              items: localMatch && localMatch.items.length > 0 ? localMatch.items : cloudOrd.items,
              timeline: localMatch?.timeline || cloudOrd.timeline,
            });
          }
          return Array.from(byId.values()).sort((a, b) => b.date.localeCompare(a.date));
        });

        if (!isSellerAuthed) {
          setMyOrderIds((prev) => {
            const set = new Set(prev);
            for (const co of cloudOrders) set.add(co.id);
            return Array.from(set);
          });
        }
      },
      () => {
        // Non-admin or unverified token fallback silently uses local order state
      }
    );

    return () => unsub();
  }, [firebaseUser, isSellerAuthed, allSellerProducts]);

  // ---- toasts
  const dismissToast = useCallback(
    (id: number) => setToasts((t) => t.filter((x) => x.id !== id)),
    []
  );
  const pushToast = useCallback(
    (t: Omit<Toast, 'id'>) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev.slice(-2), { ...t, id }]);
      setTimeout(() => dismissToast(id), 4000);
    },
    [dismissToast]
  );

  // ---- Seed initial core 13 nursery products into Firestore `/products` (100 indoor plants sync on-demand when edited)
  const seedProductsForAdmin = useCallback(async (uid: string) => {
    try {
      const existingSnap = await getDocs(collection(db, 'products'));
      if (existingSnap.empty) {
        const coreSeedItems = NormalizedInitialProducts.filter((p) => CORE_PRODUCT_IDS.has(p.id));
        for (const item of coreSeedItems) {
          const docPayload = buildFirestoreProductDoc(
            {
              ...item,
              isAvailable: item.stock > 0,
              isFeatured: Boolean(item.isBestseller || item.isSeasonal),
              status: 'published',
            },
            uid
          );
          await setDoc(doc(db, 'products', item.id), docPayload);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products (seed)');
    }
  }, []);

  const seedInitialCatalogToCloud = useCallback(async () => {
    const user = auth.currentUser;
    if (!user || user.email?.trim().toLowerCase() !== ADMIN_EMAIL || !user.emailVerified) {
      pushToast({ message: 'Only the verified Green Heaven Nursery admin Google account can seed the default catalogue.' });
      return;
    }

    try {
      const idToken = await user.getIdToken(true);
      const response = await fetch('/api/admin/seed-default-products', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'Content-Type': 'application/json',
        },
      });
      const result = await response.json().catch(() => ({})) as {
        ok?: boolean;
        error?: string;
        seededCount?: number;
        alreadyPresentCount?: number;
        catalogCount?: number;
      };
      if (!response.ok || !result.ok) {
        throw new Error(result.error || `Product seeding failed (HTTP ${response.status}).`);
      }

      // The API creates the admin marker and writes through Firebase Admin SDK.
      // Re-read once immediately, then restart the live listener for ongoing updates.
      const snapshot = await getDocs(collection(db, 'products'));
      const docs: Product[] = [];
      const metaMap = new Map<string, { authorId: string; createdAt: unknown }>();
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        metaMap.set(docSnap.id, {
          authorId: typeof data.authorId === 'string' ? data.authorId : user.uid,
          createdAt: data.createdAt ?? serverTimestamp(),
        });
        docs.push(normalizeProductFromDoc(data, docSnap.id));
      });
      docs.sort((a, b) => a.id.localeCompare(b.id));
      setRawProductDocMeta(metaMap);
      setCloudAllSellerProducts(docs);
      setCloudPublishedProducts(docs.filter((product) => product.status === 'published'));
      setIsCloudSynced(true);
      setIsCatalogLoading(false);
      setAdminAccessRevision((revision) => revision + 1);

      pushToast({
        message: `Seed complete: ${result.seededCount ?? 0} new plants added; ${result.alreadyPresentCount ?? 0} existing products kept unchanged (${result.catalogCount ?? INITIAL_PRODUCTS.length} default items total).`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown seeding error.';
      console.error('[Admin catalogue seed]', message);
      pushToast({ message: `Seed failed: ${message}` });
    }
  }, [pushToast]);

  // ---- Seller authentication (Google Auth + Passcode registration in /admins/{uid})
  const sellerLogin = (passcode: string) => {
    const ok = passcode.trim() === SELLER_PASSCODE;
    if (ok) {
      setPasscodeVerified(true);
      save(K_SELLER, true, sessionStorage);
    }
    return ok;
  };

  const sellerLoginWithGoogle = async (
    passcode: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (passcode.trim() !== SELLER_PASSCODE) {
      return { ok: false, error: 'Incorrect seller passcode. Access denied.' };
    }

    try {
      let user = auth.currentUser;
      if (!user) {
        const cred = await signInWithPopup(auth, googleProvider);
        user = cred.user;
      }

      if (!user.email) {
        return { ok: false, error: 'Google account must have a verified email address.' };
      }

      if (user.email.trim().toLowerCase() !== ADMIN_EMAIL) {
        const adminDocRef = doc(db, 'admins', user.uid);
        const existingAdmin = await getDocFromServer(adminDocRef);
        if (!existingAdmin.exists()) {
          await setDoc(adminDocRef, {
            uid: user.uid,
            email: user.email,
            accessKey: SELLER_PASSCODE,
            createdAt: serverTimestamp(),
          });
        }
      }

      setPasscodeVerified(true);
      save(K_SELLER, true, sessionStorage);

      await seedProductsForAdmin(user.uid);

      pushToast({ message: `Signed in to Seller Hub as ${user.email}` });
      return { ok: true };
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Failed to authenticate with Google.';
      return { ok: false, error: msg };
    }
  };

  const sellerLogout = async () => {
    setPasscodeVerified(false);
    sessionStorage.removeItem(K_SELLER);
    try {
      await firebaseSignOut(auth);
    } catch {
      /* ignore */
    }
    navigate('/');
  };

  // ---- customer account
  const customerLogin = (user: CustomerUser) => {
    setCustomerUser(user);
    setAuthModalOpen(false);
    pushToast({ message: `Welcome, ${user.name}` });
  };

  const customerGoogleSignIn = async (): Promise<{
    ok: boolean;
    name?: string;
    email?: string;
    error?: string;
  }> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      const displayName = user.displayName || user.email?.split('@')[0] || 'Customer';
      if (customerUser) {
        setCustomerUser({
          ...customerUser,
          name: customerUser.name || displayName,
          email: user.email || customerUser.email,
        });
      }
      pushToast({ message: `Connected Google account (${user.email})` });
      return {
        ok: true,
        name: displayName,
        email: user.email || undefined,
      };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Google Sign-In was cancelled.',
      };
    }
  };

  const customerLogout = () => {
    setCustomerUser(null);
    pushToast({ message: 'Signed out of customer profile' });
  };

  // ---- catalog CRUD (persisted directly in shared Firestore database)
  const getProduct = useCallback(
    (id: string) =>
      products.find((p) => p.id === id) || allSellerProducts.find((p) => p.id === id),
    [products, allSellerProducts]
  );

  const ensureBaselineDocInCloud = async (
    id: string
  ): Promise<{ authorId: string; createdAt: unknown } | null> => {
    const existingMeta = rawProductDocMeta.get(id);
    if (existingMeta) return existingMeta;
    const user = auth.currentUser;
    if (!user) return null;

    const target = allSellerProducts.find((p) => p.id === id) || BASE_PRODUCT_MAP.get(id);
    if (!target) return null;

    const payload = buildFirestoreProductDoc(
      {
        ...target,
        id,
        isAvailable: target.isAvailable ?? target.stock > 0,
        isFeatured: target.isFeatured ?? Boolean(target.isBestseller || target.isSeasonal),
        status: target.status ?? 'published',
      },
      user.uid
    );
    await setDoc(doc(db, 'products', id), payload);
    const snap = await getDocFromServer(doc(db, 'products', id));
    const d = snap.data();
    return {
      authorId: typeof d?.authorId === 'string' ? d.authorId : user.uid,
      createdAt: d?.createdAt ?? serverTimestamp(),
    };
  };

  const addProduct: NurseryContextType['addProduct'] = async (data) => {
    const user = auth.currentUser;
    if (!user) {
      pushToast({ message: 'Please sign in to Seller Hub with Google to publish products.' });
      return false;
    }
    const newId = `prod-${Date.now()}`;
    try {
      await seedProductsForAdmin(user.uid);

      const docPayload = buildFirestoreProductDoc(
        {
          ...data,
          id: newId,
          rating: 0,
          reviewsCount: 0,
          isNewArrival: true,
          isAvailable: data.isAvailable ?? data.stock > 0,
          isFeatured: data.isFeatured ?? false,
          status: data.status ?? 'published',
        },
        user.uid
      );
      await setDoc(doc(db, 'products', newId), docPayload);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `products/${newId}`);
      pushToast({ message: 'Failed to save product to cloud database.' });
      return false;
    }
  };

  const updateProduct: NurseryContextType['updateProduct'] = async (id, patch) => {
    const user = auth.currentUser;
    if (!user) {
      pushToast({ message: 'Please sign in to Seller Hub to update products.' });
      return false;
    }
    const current = allSellerProducts.find((p) => p.id === id);
    if (!current) return false;

    try {
      const meta = await ensureBaselineDocInCloud(id);
      const merged: Product = {
        ...current,
        ...patch,
        id,
      };
      const docPayload = buildFirestoreProductDoc(
        merged,
        meta?.authorId || user.uid,
        meta?.createdAt
      );
      await setDoc(doc(db, 'products', id), docPayload);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
      pushToast({ message: 'Failed to update product in cloud database.' });
      return false;
    }
  };

  const updateProductStock = async (id: string, delta: number) => {
    const current = allSellerProducts.find((p) => p.id === id);
    if (!current) return;
    const nextStock = Math.max(0, current.stock + delta);
    await updateProduct(id, {
      stock: nextStock,
      isAvailable: nextStock > 0,
    });
  };

  const updateProductPrice = async (id: string, price: number) => {
    const current = allSellerProducts.find((p) => p.id === id);
    if (!current) return;
    const nextPrice = Math.max(1, price);
    const patch: Partial<Product> = { price: nextPrice };
    if (current.originalPrice && current.originalPrice < nextPrice) {
      patch.originalPrice = nextPrice;
    }
    await updateProduct(id, patch);
  };

  const toggleProductStatus = async (id: string) => {
    const current = allSellerProducts.find((p) => p.id === id);
    if (!current) return;
    const nextStatus = current.status === 'draft' ? 'published' : 'draft';
    const ok = await updateProduct(id, { status: nextStatus });
    if (ok) {
      pushToast({
        message:
          nextStatus === 'published'
            ? `Published "${current.name}" to public storefront`
            : `Unpublished "${current.name}" (moved to Drafts)`,
      });
    }
  };

  const toggleProductAvailability = async (id: string) => {
    const current = allSellerProducts.find((p) => p.id === id);
    if (!current) return;
    const currentAvail = current.isAvailable ?? current.stock > 0;
    const nextAvail = !currentAvail;
    const nextStock = nextAvail ? Math.max(1, current.stock || 10) : 0;
    const ok = await updateProduct(id, {
      isAvailable: nextAvail,
      stock: nextStock,
    });
    if (ok) {
      pushToast({
        message: nextAvail
          ? `Marked "${current.name}" as Available (${nextStock} in stock)`
          : `Marked "${current.name}" as Out of Stock / Unavailable`,
      });
    }
  };

  const toggleProductFeatured = async (id: string) => {
    const current = allSellerProducts.find((p) => p.id === id);
    if (!current) return;
    const nextFeatured = !current.isFeatured;
    const ok = await updateProduct(id, {
      isFeatured: nextFeatured,
      isBestseller: nextFeatured,
    });
    if (ok) {
      pushToast({
        message: nextFeatured
          ? `Featured "${current.name}" on homepage`
          : `Removed "${current.name}" from featured plants`,
      });
    }
  };

  const deleteProduct = async (id: string): Promise<boolean> => {
    const user = auth.currentUser;
    if (!user) {
      pushToast({ message: 'Please sign in to Seller Hub to delete products.' });
      return false;
    }
    try {
      await seedProductsForAdmin(user.uid);
      await deleteDoc(doc(db, 'products', id));
      setLines((prev) => prev.filter((l) => l.productId !== id));
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `products/${id}`);
      pushToast({ message: 'Failed to delete product from cloud database.' });
      return false;
    }
  };

  // ---- wishlist
  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );
  const toggleWishlist = useCallback(
    (productId: string) => {
      const p = products.find((x) => x.id === productId);
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [productId, ...prev];
        pushToast({
          message: exists
            ? `Removed ${p?.name ?? 'plant'} from wishlist`
            : `Saved ${p?.name ?? 'plant'} to wishlist`,
          actionLabel: exists ? undefined : 'View wishlist',
          actionTo: exists ? undefined : '/wishlist',
        });
        return next;
      });
    },
    [products, pushToast]
  );

  // ---- recently viewed & recent searches
  const recordProductView = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) =>
      [productId, ...prev.filter((id) => id !== productId)].slice(0, 8)
    );
  }, []);

  const addRecentSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) =>
      [clean, ...prev.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6)
    );
  }, []);

  const clearRecentSearches = useCallback(() => setRecentSearches([]), []);

  // ---- banners
  const updateBannerConfig = useCallback((patch: Partial<StoreBannerConfig>) => {
    setBannerConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  // ---- cart
  const capFor = (p: Product) => Math.min(p.stock, MAX_QTY_PER_ITEM);

  const cart: CartItem[] = useMemo(
    () =>
      lines
        .map((l) => {
          const product = products.find((p) => p.id === l.productId);
          return product
            ? { product, quantity: Math.min(l.quantity, Math.max(capFor(product), 0)) }
            : null;
        })
        .filter((x): x is CartItem => !!x && x.quantity > 0),
    [lines, products]
  );

  const addToCart = (product: Product, quantity = 1, openDrawer = false) => {
    const cap = capFor(product);
    if (cap <= 0) {
      pushToast({ message: `${product.name} is out of stock` });
      return;
    }
    const existing = lines.find((l) => l.productId === product.id)?.quantity ?? 0;
    const next = Math.min(existing + quantity, cap);
    setLines((prev) =>
      prev.some((l) => l.productId === product.id)
        ? prev.map((l) => (l.productId === product.id ? { ...l, quantity: next } : l))
        : [...prev, { productId: product.id, quantity: next }]
    );
    if (openDrawer) {
      setCartDrawerOpen(true);
    } else {
      pushToast(
        next < existing + quantity
          ? {
              message: `Maximum ${cap} available for ${product.name}`,
              actionLabel: 'View Cart',
              actionTo: '/cart',
            }
          : {
              message: `Added ${product.name} to cart`,
              actionLabel: 'View Cart',
              actionTo: '/cart',
            }
      );
    }
  };

  const removeFromCart = (id: string) =>
    setLines((prev) => prev.filter((l) => l.productId !== id));

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) return removeFromCart(id);
    const p = products.find((x) => x.id === id);
    const cap = p ? capFor(p) : MAX_QTY_PER_ITEM;
    setLines((prev) =>
      prev.map((l) => (l.productId === id ? { ...l, quantity: Math.min(quantity, cap) } : l))
    );
  };

  const clearCart = () => setLines([]);

  const cartTotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const cartMrpTotal = cart.reduce(
    (s, i) => s + (i.product.originalPrice ?? i.product.price) * i.quantity,
    0
  );
  const cartItemCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartHasOnlyServices = cart.length > 0 && cart.every((i) => i.product.isService);

  // ---- orders
  const nextOrderId = (existing: Order[]) => {
    const max = existing.reduce(
      (m, o) => Math.max(m, parseInt(o.id.replace(/\D/g, ''), 10) || 0),
      1000
    );
    return `GHN-${max + 1}`;
  };

  const syncNewOrderToFirestore = async (order: Order) => {
    const user = auth.currentUser;
    if (!user) throw new Error('Please sign in again before placing your order.');
    try {
      const payload = buildFirestoreOrderCreateDoc(order, user.uid);
      await setDoc(doc(db, 'orders', order.id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `orders/${order.id}`);
      throw error;
    }
  };

  const upsertServerOrder = (order: Order) => {
    setOrders((prev) => [order, ...prev.filter((existing) => existing.id !== order.id)]);
    setMyOrderIds((prev) => Array.from(new Set([order.id, ...prev])));
  };

  const placeOrder = async (input: NewOrderInput): Promise<PlaceOrderResult> => {
    if (!customerUser) {
      setAuthModalOpen(true);
      return { ok: false, error: 'Please sign in to your account before placing an order.' };
    }
    if (!input.customerName.trim()) return { ok: false, error: 'Please enter your full name.' };
    if (!isValidPhone(input.customerPhone))
      return { ok: false, error: 'Enter a valid 10-digit Indian mobile number.' };
    if (input.lines.length === 0) return { ok: false, error: 'Your cart is empty.' };

    const items: Order['items'] = [];
    for (const l of input.lines) {
      const p = products.find((x) => x.id === l.productId);
      if (!p) return { ok: false, error: 'An item in your cart is no longer available.' };
      if (p.stock < l.quantity)
        return {
          ok: false,
          error: `${p.name}: only ${p.stock} left in stock. Please update your cart.`,
        };
      items.push({
        productId: p.id,
        name: p.name,
        quantity: l.quantity,
        price: p.price,
        image: getResolvedPlantImageUrl(p) || '/images/indoor_plants.jpg',
      });
    }
    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const deliveryFee = deliveryFeeFor(input.deliveryType, subtotal);
    const initialPaymentStatus: PaymentStatus =
      input.paymentStatus || (input.upiRefNumber?.trim() ? 'PAID' : 'PENDING');

    const order: Order = {
      id: nextOrderId(orders),
      date: now(),
      customerId: auth.currentUser?.uid,
      customerName: input.customerName.trim(),
      customerPhone: input.customerPhone.trim(),
      customerAddress: input.customerAddress,
      pincode: input.pincode,
      items,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      deliveryType: input.deliveryType,
      paymentMethod: input.paymentMethod,
      paymentStatus: initialPaymentStatus,
      razorpayOrderId: input.razorpayOrderId?.trim() || undefined,
      upiRefNumber: input.upiRefNumber?.trim() || undefined,
      status: 'Pending',
      notes: input.notes?.trim() || undefined,
      timeline: [
        {
          status: 'Pending',
          at: now(),
          note:
            input.paymentMethod === 'RAZORPAY'
              ? 'Order created — awaiting Razorpay payment verification'
              : 'Order placed by customer',
        },
      ],
    };

    // Wait for the pending order document before asking the server to create a payment.
    try {
      await syncNewOrderToFirestore(order);
    } catch {
      return { ok: false, error: 'We could not save your order securely. Please try again.' };
    }

    // If seller is authenticated in this session and order isn't deferred, decrement cloud stock
    if (auth.currentUser && isSellerAuthed && !input.deferCartClear) {
      for (const it of items) {
        const p = allSellerProducts.find((x) => x.id === it.productId);
        if (p) {
          void updateProductStock(p.id, -it.quantity);
        }
      }
    }

    setOrders((prev) => [order, ...prev]);
    setMyOrderIds((prev) => [order.id, ...prev]);
    if (!input.deferCartClear) {
      setLines((prev) =>
        prev.filter((l) => !input.lines.some((x) => x.productId === l.productId))
      );
    }
    return { ok: true, order };
  };

  /**
   * Updates an order's paymentStatus ('PENDING' | 'PAID' | 'FAILED') and Razorpay/UPI references
   * both in local state and in Firebase Firestore `/orders/{orderId}` after server-side verification.
   */
  const updateOrderPayment = async (orderId: string, patch: OrderPaymentPatch) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const nextMethod = patch.paymentMethod ?? o.paymentMethod;
        const nextStatus = patch.paymentStatus;
        const noteText =
          patch.note ||
          (nextStatus === 'PAID'
            ? `Payment verified (${patch.razorpayPaymentId || patch.upiRefNumber || nextMethod})`
            : nextStatus === 'FAILED'
            ? 'Payment attempt failed or was declined'
            : 'Payment pending verification');
        return {
          ...o,
          paymentMethod: nextMethod,
          paymentStatus: nextStatus,
          razorpayOrderId: patch.razorpayOrderId ?? o.razorpayOrderId,
          razorpayPaymentId: patch.razorpayPaymentId ?? o.razorpayPaymentId,
          razorpaySignature: patch.razorpaySignature ?? o.razorpaySignature,
          customerName: patch.customerName ?? o.customerName,
          customerPhone: patch.customerPhone ?? o.customerPhone,
          customerAddress: patch.customerAddress ?? o.customerAddress,
          pincode: patch.pincode ?? o.pincode,
          upiRefNumber: patch.upiRefNumber ?? o.upiRefNumber,
          timeline: [...(o.timeline ?? []), { status: o.status, at: now(), note: noteText }],
        };
      })
    );

    if (patch.clearCartLines && patch.clearCartLines.length > 0) {
      const clearIds = new Set(patch.clearCartLines.map((l) => l.productId));
      setLines((prev) => prev.filter((l) => !clearIds.has(l.productId)));
    }

    // Razorpay PAID is persisted only by the verified server/Admin SDK.
    // Keep the optimistic local update above, but never let the browser write PAID.
    if (patch.paymentMethod === 'RAZORPAY' && patch.paymentStatus === 'PAID') return;

    // Sync only non-paid payment updates to Firestore.
    if (auth.currentUser) {
      try {
        const firestoreUpdate: Record<string, unknown> = {
          paymentStatus: patch.paymentStatus,
          updatedAt: serverTimestamp(),
        };
        if (patch.paymentMethod) {
          firestoreUpdate.paymentMethod = patch.paymentMethod;
        }
        if (patch.razorpayOrderId) {
          firestoreUpdate.razorpayOrderId = patch.razorpayOrderId.slice(0, 80);
        }
        if (patch.razorpayPaymentId) {
          firestoreUpdate.razorpayPaymentId = patch.razorpayPaymentId.slice(0, 80);
        }
        if (patch.razorpaySignature) {
          firestoreUpdate.razorpaySignature = patch.razorpaySignature.slice(0, 160);
        }
        if (patch.customerName) firestoreUpdate.customerName = patch.customerName.slice(0, 120);
        if (patch.customerPhone) firestoreUpdate.customerPhone = patch.customerPhone.slice(0, 24);
        if (patch.customerAddress) firestoreUpdate.customerAddress = patch.customerAddress.slice(0, 600);
        if (patch.pincode) firestoreUpdate.pincode = patch.pincode.slice(0, 6);
        if (patch.upiRefNumber) {
          firestoreUpdate.upiRefNumber = patch.upiRefNumber.slice(0, 60);
        }
        await updateDoc(doc(db, 'orders', orderId), firestoreUpdate);
      } catch {
        // If order doc was created before sign-in, create it now with verified payment fields
        const target = orders.find((x) => x.id === orderId);
        if (target && auth.currentUser) {
          try {
            const fullOrder: Order = {
              ...target,
              paymentMethod: patch.paymentMethod ?? target.paymentMethod,
              paymentStatus: patch.paymentStatus,
              razorpayOrderId: patch.razorpayOrderId ?? target.razorpayOrderId,
              razorpayPaymentId: patch.razorpayPaymentId ?? target.razorpayPaymentId,
              razorpaySignature: patch.razorpaySignature ?? target.razorpaySignature,
              customerName: patch.customerName ?? target.customerName,
              customerPhone: patch.customerPhone ?? target.customerPhone,
              customerAddress: patch.customerAddress ?? target.customerAddress,
              pincode: patch.pincode ?? target.pincode,
              upiRefNumber: patch.upiRefNumber ?? target.upiRefNumber,
            };
            await setDoc(
              doc(db, 'orders', orderId),
              buildFirestoreOrderCreateDoc(fullOrder, auth.currentUser.uid)
            );
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `orders/${orderId}`);
          }
        }
      }
    }
  };

  const transition = (id: string, patch: Partial<Order>, status: OrderStatus, note?: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === id
          ? {
              ...o,
              ...patch,
              status,
              timeline: [...(o.timeline ?? []), { status, at: now(), note }],
            }
          : o
      )
    );

    if (auth.currentUser) {
      const firestorePatch: Record<string, unknown> = {
        status,
        updatedAt: serverTimestamp(),
      };
      if (patch.cancelReason) firestorePatch.cancelReason = patch.cancelReason.slice(0, 300);
      if (patch.cancelledBy) firestorePatch.cancelledBy = patch.cancelledBy;
      if (patch.trackingNumber) firestorePatch.trackingNumber = patch.trackingNumber.slice(0, 80);
      void updateDoc(doc(db, 'orders', id), firestorePatch).catch(() => {
        /* ignore if doc is local-only */
      });
    }
  };

  const acceptOrder = (id: string) =>
    transition(id, {}, 'Ready to Ship', 'Nursery verified & confirmed order');

  const cancelOrder = (
    id: string,
    reason = 'Cancelled by seller',
    by: 'customer' | 'seller' = 'seller'
  ) => {
    const o = orders.find((x) => x.id === id);
    if (!o || o.status === 'Cancelled' || o.status === 'Delivered') return;
    transition(id, { cancelReason: reason, cancelledBy: by }, 'Cancelled', reason);
  };

  const markOrderShipped = (id: string, trackingNumber?: string) =>
    transition(
      id,
      { trackingNumber: trackingNumber || `GHN-TRK-${Date.now().toString().slice(-6)}` },
      'Shipped',
      'Dispatched from Kawaimari nursery'
    );

  const markOrderDelivered = (id: string) =>
    transition(id, {}, 'Delivered', 'Delivered to customer');

  const resetToDefaults = async () => {
    await seedInitialCatalogToCloud();
    setOrders(INITIAL_ORDERS);
    setLines([]);
    setMyOrderIds([]);
    setBannerConfig(STORE_CONFIG.defaultBanners);
  };

  const loadDemoOrders = () =>
    setOrders((prev) => [
      ...INITIAL_ORDERS.filter((d) => !prev.some((o) => o.id === d.id)),
      ...prev,
    ]);

  // ---- stats
  const count = (s: OrderStatus) => orders.filter((o) => o.status === s).length;
  const pendingOrdersCount = count('Pending');
  const readyToShipCount = count('Ready to Ship');
  const shippedCount = count('Shipped');
  const deliveredCount = count('Delivered');
  const cancelledCount = count('Cancelled');
  const paidOrdersCount = orders.filter(
    (o) => o.status !== 'Cancelled' && o.paymentStatus === 'PAID'
  ).length;
  const totalSales = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((s, o) => s + o.total, 0);

  return (
    <Ctx.Provider
      value={{
        mode,
        setMode,
        isSellerAuthed,
        firebaseUser,
        isAuthReady,
        sellerLogin,
        sellerLoginWithGoogle,
        sellerLogout,
        customerUser,
        customerLogin,
        customerGoogleSignIn,
        customerLogout,
        isAuthModalOpen,
        setAuthModalOpen,
        products,
        allSellerProducts,
        isCatalogLoading,
        isCloudSynced,
        getProduct,
        addProduct,
        updateProduct,
        updateProductStock,
        updateProductPrice,
        toggleProductStatus,
        toggleProductAvailability,
        toggleProductFeatured,
        deleteProduct,
        seedInitialCatalogToCloud,
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartTotal,
        cartMrpTotal,
        cartItemCount,
        cartHasOnlyServices,
        isCartDrawerOpen,
        setCartDrawerOpen,
        wishlistIds,
        toggleWishlist,
        isWishlisted,
        recentlyViewedIds,
        recordProductView,
        recentSearches,
        addRecentSearch,
        clearRecentSearches,
        bannerConfig,
        updateBannerConfig,
        orders,
        placeOrder,
        upsertServerOrder,
        updateOrderPayment,
        acceptOrder,
        cancelOrder,
        markOrderShipped,
        markOrderDelivered,
        myOrderIds,
        toasts,
        pushToast,
        dismissToast,
        pendingOrdersCount,
        readyToShipCount,
        shippedCount,
        deliveredCount,
        cancelledCount,
        paidOrdersCount,
        totalSales,
        activeOrdersCount: pendingOrdersCount + readyToShipCount,
        resetToDefaults,
        loadDemoOrders,
      }}
    >
      {children}
    </Ctx.Provider>
  );
};

export const useNursery = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useNursery must be used within a NurseryProvider');
  return c;
};
