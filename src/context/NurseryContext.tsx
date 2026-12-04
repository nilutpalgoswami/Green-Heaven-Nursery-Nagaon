import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CartItem,
  CustomerUser,
  NewOrderInput,
  Order,
  OrderStatus,
  PlaceOrderResult,
  Product,
  StoredCartLine,
} from '../types/nursery';
import { INITIAL_PRODUCTS, INITIAL_ORDERS } from '../data/initialCatalog';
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

  // Customer Account (persisted locally)
  customerUser: CustomerUser | null;
  customerLogin: (user: CustomerUser) => void;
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
  placeOrder: (input: NewOrderInput) => PlaceOrderResult;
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

  const imagesArr = Array.isArray(raw.images)
    ? (raw.images.filter((x) => typeof x === 'string' && x.length > 0) as string[])
    : typeof raw.image === 'string' && raw.image
    ? [raw.image]
    : base?.image
    ? [base.image]
    : [];

  const primaryImg =
    typeof raw.image === 'string' && raw.image
      ? raw.image
      : imagesArr[0] || base?.image || '/images/monstera.jpg';

  const stockNum = typeof raw.stock === 'number' ? raw.stock : base?.stock ?? 0;
  const isAvailableBool =
    typeof raw.isAvailable === 'boolean' ? raw.isAvailable : stockNum > 0;

  return {
    id: docId,
    name: typeof raw.name === 'string' ? raw.name : base?.name ?? 'Nursery Plant',
    category: (raw.category as Product['category']) || base?.category || 'Indoor Plants',
    price: typeof raw.price === 'number' ? raw.price : base?.price ?? 250,
    originalPrice:
      typeof raw.originalPrice === 'number' && raw.originalPrice > ( Number(raw.price) || 0)
        ? raw.originalPrice
        : undefined,
    stock: isAvailableBool ? stockNum : 0,
    image: primaryImg,
    images: imagesArr.length > 0 ? imagesArr : [primaryImg],
    description:
      typeof raw.description === 'string' ? raw.description : base?.description ?? '',
    careLevel: (raw.careLevel as Product['careLevel']) || base?.careLevel || 'Easy',
    sunlight: typeof raw.sunlight === 'string' ? raw.sunlight : base?.sunlight ?? 'Bright Indirect Light',
    wateringGuide:
      typeof raw.wateringGuide === 'string' ? raw.wateringGuide : base?.wateringGuide,
    potSize: typeof raw.potSize === 'string' ? raw.potSize : base?.potSize,
    badge: typeof raw.badge === 'string' ? raw.badge : undefined,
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

const now = () => new Date().toISOString();

const NormalizedInitialProducts: Product[] = INITIAL_PRODUCTS.map((p) => ({
  ...p,
  images: p.images && p.images.length > 0 ? p.images : [p.image],
  isAvailable: p.stock > 0,
  isFeatured: Boolean(p.isBestseller || p.isSeasonal),
  status: 'published',
}));

export const NurseryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const route = useRoute();
  const mode: 'storefront' | 'seller' = route.path[0] === 'seller' ? 'seller' : 'storefront';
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

  const [orders, setOrders] = useState<Order[]>(() => load<Order[]>(K_ORDERS, INITIAL_ORDERS));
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

  // Seller is authenticated when passcode is verified AND Firebase user is signed in
  const isSellerAuthed = Boolean(passcodeVerified && firebaseUser);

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

  // 2. Real-time Public Listener: All visitors across all browsers/devices get published products from Firestore
  useEffect(() => {
    const q = query(collection(db, 'products'), where('status', '==', 'published'));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const docs: Product[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          docs.push(normalizeProductFromDoc(data, docSnap.id));
        });
        // Sort newest created first, keeping stable order
        docs.sort((a, b) => {
          if (a.createdAt && b.createdAt && a.createdAt !== b.createdAt) {
            return b.createdAt.localeCompare(a.createdAt);
          }
          return a.id.localeCompare(b.id);
        });
        setCloudPublishedProducts(docs);
        setIsCloudSynced(true);
        setIsCatalogLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'products');
        setIsCatalogLoading(false);
      }
    );
    return () => unsub();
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
  }, [isSellerAuthed, firebaseUser]);

  /**
   * Public products shown on storefront (`Home`, `Listing`, `Search`, `ProductPage`):
   * - If Firestore has documents (or seller has initialized the catalog), use live published Firestore docs.
   * - If Firestore is completely empty (before first seller cloud seed), fall back to NormalizedInitialProducts
   *   so the storefront is never blank prior to first admin login.
   */
  const products: Product[] = useMemo(() => {
    if (cloudAllSellerProducts !== null) {
      if (cloudAllSellerProducts.length === 0) {
        return NormalizedInitialProducts;
      }
      return cloudAllSellerProducts.filter((p) => p.status !== 'draft');
    }
    if (cloudPublishedProducts !== null && cloudPublishedProducts.length > 0) {
      // Merge with baseline products if baseline hasn't been seeded yet, or return cloudPublishedProducts directly
      const hasSeededBaseline = cloudPublishedProducts.some((p) => BASE_PRODUCT_MAP.has(p.id));
      if (hasSeededBaseline) {
        return cloudPublishedProducts;
      }
      // If seller added new products before baseline was seeded, include both new cloud products and baseline
      const cloudIds = new Set(cloudPublishedProducts.map((p) => p.id));
      return [
        ...cloudPublishedProducts,
        ...NormalizedInitialProducts.filter((p) => !cloudIds.has(p.id)),
      ];
    }
    return NormalizedInitialProducts;
  }, [cloudPublishedProducts, cloudAllSellerProducts]);

  /**
   * All products for the Seller Dashboard (includes both `published` and `draft` products):
   */
  const allSellerProducts: Product[] = useMemo(() => {
    if (cloudAllSellerProducts !== null && cloudAllSellerProducts.length > 0) {
      return cloudAllSellerProducts;
    }
    return products;
  }, [cloudAllSellerProducts, products]);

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

  // ---- Seed initial 13 nursery products into Firestore `/products`
  const seedProductsForAdmin = useCallback(async (uid: string) => {
    try {
      const existingSnap = await getDocs(collection(db, 'products'));
      if (existingSnap.empty) {
        for (const item of NormalizedInitialProducts) {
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
    if (!auth.currentUser) {
      pushToast({ message: 'Please sign in as Seller to sync catalog to cloud database.' });
      return;
    }
    try {
      for (const item of NormalizedInitialProducts) {
        const meta = rawProductDocMeta.get(item.id);
        const docPayload = buildFirestoreProductDoc(
          {
            ...item,
            isAvailable: item.stock > 0,
            isFeatured: Boolean(item.isBestseller || item.isSeasonal),
            status: 'published',
          },
          meta?.authorId || auth.currentUser.uid,
          meta?.createdAt
        );
        await setDoc(doc(db, 'products', item.id), docPayload);
      }
      pushToast({ message: 'Synced all 13 default nursery products to cloud database!' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products');
      pushToast({ message: 'Could not sync default catalog to cloud database.' });
    }
  }, [pushToast, rawProductDocMeta]);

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

      // If user is not the primary owner email, register their UID in `/admins/{uid}` using the verified passcode
      if (user.email !== 'abhiraj48411@gmail.com') {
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

      // Seed baseline nursery catalog into Firestore if collection is currently empty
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

  const ensureBaselineDocInCloud = async (id: string): Promise<{ authorId: string; createdAt: unknown } | null> => {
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
      // Ensure baseline catalog is seeded before adding so all 13 default products remain in Firestore too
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

  const placeOrder = (input: NewOrderInput): PlaceOrderResult => {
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
        image: p.image,
      });
    }
    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const deliveryFee = deliveryFeeFor(input.deliveryType, subtotal);
    const order: Order = {
      id: nextOrderId(orders),
      date: now(),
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
      upiRefNumber: input.upiRefNumber?.trim() || undefined,
      status: 'Pending',
      notes: input.notes?.trim() || undefined,
      timeline: [{ status: 'Pending', at: now(), note: 'Order placed by customer' }],
    };

    // If seller is authenticated in this session, also decrement cloud stock
    if (auth.currentUser && isSellerAuthed) {
      for (const it of items) {
        const p = allSellerProducts.find((x) => x.id === it.productId);
        if (p) {
          void updateProductStock(p.id, -it.quantity);
        }
      }
    }

    setOrders((prev) => [order, ...prev]);
    setMyOrderIds((prev) => [order.id, ...prev]);
    setLines((prev) =>
      prev.filter((l) => !input.lines.some((x) => x.productId === l.productId))
    );
    return { ok: true, order };
  };

  const transition = (id: string, patch: Partial<Order>, status: OrderStatus, note?: string) =>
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
