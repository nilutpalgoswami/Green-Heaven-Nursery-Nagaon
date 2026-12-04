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

  // Seller access (client-side gate only)
  isSellerAuthed: boolean;
  sellerLogin: (passcode: string) => boolean;
  sellerLogout: () => void;

  // Customer Account (persisted locally)
  customerUser: CustomerUser | null;
  customerLogin: (user: CustomerUser) => void;
  customerLogout: () => void;
  isAuthModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;

  // Catalog
  products: Product[];
  getProduct: (id: string) => Product | undefined;
  addProduct: (p: Omit<Product, 'id' | 'rating' | 'reviewsCount'>) => void;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  updateProductStock: (id: string, delta: number) => void;
  updateProductPrice: (id: string, newPrice: number) => void;
  deleteProduct: (id: string) => void;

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

  resetToDefaults: () => void;
  loadDemoOrders: () => void;
}

const Ctx = createContext<NurseryContextType | undefined>(undefined);

const K_PRODUCTS = 'ghn_catalog_v3';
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

function migrateCatalog(stored: Product[]): Product[] {
  const map = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
  return stored.map((p) => {
    const base = map.get(p.id);
    if (!base) return p;
    return {
      ...base,
      ...p,
      spaceTags: p.spaceTags ?? base.spaceTags,
      wateringGuide: p.wateringGuide ?? base.wateringGuide,
      potSize: p.potSize ?? base.potSize,
      isBestseller: p.isBestseller ?? base.isBestseller,
      isNewArrival: p.isNewArrival ?? base.isNewArrival,
      isTrending: p.isTrending ?? base.isTrending,
    };
  });
}

const now = () => new Date().toISOString();

export const NurseryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const route = useRoute();
  const mode: 'storefront' | 'seller' = route.path[0] === 'seller' ? 'seller' : 'storefront';
  const setMode = (m: 'storefront' | 'seller') => navigate(m === 'seller' ? '/seller' : '/');

  const [products, setProducts] = useState<Product[]>(() =>
    migrateCatalog(load(K_PRODUCTS, INITIAL_PRODUCTS))
  );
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
  const [isSellerAuthed, setSellerAuthed] = useState<boolean>(() =>
    load(K_SELLER, false, sessionStorage)
  );

  useEffect(() => save(K_PRODUCTS, products), [products]);
  useEffect(() => save(K_ORDERS, orders), [orders]);
  useEffect(() => save(K_CART, lines), [lines]);
  useEffect(() => save(K_MINE, myOrderIds), [myOrderIds]);
  useEffect(() => save(K_WISHLIST, wishlistIds), [wishlistIds]);
  useEffect(() => save(K_RECENT_VIEWS, recentlyViewedIds), [recentlyViewedIds]);
  useEffect(() => save(K_RECENT_SEARCH, recentSearches), [recentSearches]);
  useEffect(() => save(K_CUSTOMER, customerUser), [customerUser]);
  useEffect(() => save(K_BANNERS, bannerConfig), [bannerConfig]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!e.newValue) return;
      try {
        if (e.key === K_PRODUCTS) setProducts(migrateCatalog(JSON.parse(e.newValue)));
        if (e.key === K_ORDERS) setOrders(JSON.parse(e.newValue));
        if (e.key === K_BANNERS) setBannerConfig(JSON.parse(e.newValue));
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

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

  // ---- seller gate
  const sellerLogin = (passcode: string) => {
    const ok = passcode === SELLER_PASSCODE;
    if (ok) {
      setSellerAuthed(true);
      save(K_SELLER, true, sessionStorage);
    }
    return ok;
  };
  const sellerLogout = () => {
    setSellerAuthed(false);
    sessionStorage.removeItem(K_SELLER);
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

  // ---- catalog
  const getProduct = useCallback((id: string) => products.find((p) => p.id === id), [products]);

  const addProduct: NurseryContextType['addProduct'] = (data) =>
    setProducts((prev) => [
      { ...data, id: `prod-${Date.now()}`, rating: 0, reviewsCount: 0, isNewArrival: true },
      ...prev,
    ]);
  const updateProduct: NurseryContextType['updateProduct'] = (id, patch) =>
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  const updateProductStock = (id: string, delta: number) =>
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, stock: Math.max(0, p.stock + delta) } : p))
    );
  const updateProductPrice = (id: string, price: number) =>
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, price: Math.max(1, price) } : p))
    );
  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setLines((prev) => prev.filter((l) => l.productId !== id));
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
    setRecentlyViewedIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 8));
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

    setProducts((prev) =>
      prev.map((p) => {
        const it = items.find((i) => i.productId === p.id);
        return it ? { ...p, stock: Math.max(0, p.stock - it.quantity) } : p;
      })
    );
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
    setProducts((prev) =>
      prev.map((p) => {
        const it = o.items.find((i) => i.productId === p.id);
        return it ? { ...p, stock: p.stock + it.quantity } : p;
      })
    );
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

  const resetToDefaults = () => {
    setProducts(INITIAL_PRODUCTS);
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
        sellerLogin,
        sellerLogout,
        customerUser,
        customerLogin,
        customerLogout,
        isAuthModalOpen,
        setAuthModalOpen,
        products,
        getProduct,
        addProduct,
        updateProduct,
        updateProductStock,
        updateProductPrice,
        deleteProduct,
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
