import React, { useEffect, useState } from 'react';
import { Heart, Leaf, Minus, Plus, ShoppingBag, Star, Trash2, X, User } from 'lucide-react';
import { useNursery } from '../../context/NurseryContext';
import { Link, navigate } from '../../lib/router';
import { discountPct, inr } from '../../lib/format';
import { Product } from '../../types/nursery';
import { FREE_DELIVERY_ABOVE, MAX_QTY_PER_ITEM } from '../../config/storeConfig';

export const BotanicalImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`bg-[#E8F1EC] text-[#1B4332] flex flex-col items-center justify-center p-4 text-center ${className}`}
      >
        <Leaf className="w-8 h-8 opacity-60 mb-1.5" />
        <span className="text-xs font-medium line-clamp-2 px-2">{alt || 'Green Heaven Nursery'}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const RatingChip: React.FC<{ rating: number; count: number }> = ({ rating, count }) => {
  if (!count) return <span className="text-xs text-[#525B54]">New nursery listing</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[#525B54] tabular-nums">
      <span className="inline-flex items-center gap-0.5 text-[#181C18] font-semibold">
        <Star className="w-3.5 h-3.5 fill-[#1E7E4E] text-[#1E7E4E]" aria-hidden />
        {rating.toFixed(1)}
      </span>
      <span aria-hidden="true">·</span>
      <span>{count.toLocaleString('en-IN')} reviews</span>
    </span>
  );
};

export const Price: React.FC<{ product: Product; big?: boolean }> = ({ product, big }) => {
  const off = discountPct(product.price, product.originalPrice);
  return (
    <div className="flex items-baseline flex-wrap gap-x-2 tabular-nums">
      <span className={`font-bold text-[#181C18] ${big ? 'text-2xl sm:text-3xl' : 'text-[15px]'}`}>
        {inr(product.price)}
      </span>
      {off > 0 && (
        <>
          <span className={`text-[#525B54] line-through ${big ? 'text-base' : 'text-xs'}`}>
            {inr(product.originalPrice!)}
          </span>
          <span className={`text-[#1E7E4E] font-semibold ${big ? 'text-sm' : 'text-xs'}`}>
            {off}% off
          </span>
        </>
      )}
    </div>
  );
};

export const StockNote: React.FC<{ stock: number }> = ({ stock }) =>
  stock === 0 ? (
    <span className="text-xs font-semibold text-[#B91C1C]">Out of stock</span>
  ) : stock <= 5 ? (
    <span className="text-xs font-semibold text-[#B45309] tabular-nums">Only {stock} left</span>
  ) : (
    <span className="text-xs text-[#1E7E4E] font-medium">In stock</span>
  );

export const ProductCard: React.FC<{ product: Product }> = ({ product: p }) => {
  const { addToCart, toggleWishlist, isWishlisted } = useNursery();
  const wished = isWishlisted(p.id);

  return (
    <article className="bg-white rounded-[18px] border border-[#E5E9E1] elevated-hover flex flex-col overflow-hidden group relative shadow-[0_5px_22px_rgba(27,57,38,0.045)] hover:shadow-[0_16px_36px_rgba(27,57,38,0.11)]">
      <div className="relative bg-[#F2F4EC] aspect-square overflow-hidden">
        <Link to={`/product/${p.id}`} className="block w-full h-full" aria-label={p.name}>
          <BotanicalImage
            src={p.image}
            alt={p.name}
            className={`w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200 ${
              p.stock === 0 ? 'opacity-50' : ''
            }`}
          />
        </Link>

        {p.badge && (
          <span className="absolute top-2.5 left-2.5 text-[11px] font-semibold text-[#181C18] bg-white/95 px-2.5 py-0.5 rounded-full border border-[#E4E8E5]">
            {p.badge}
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(p.id)}
          aria-label={wished ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 border border-[#E4E8E5] flex items-center justify-center text-[#181C18] hover:text-[#B91C1C] transition-colors"
        >
          <Heart className={`w-4 h-4 ${wished ? 'fill-[#B91C1C] text-[#B91C1C]' : ''}`} />
        </button>

        {p.stock === 0 && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
            <span className="text-xs font-semibold text-[#B91C1C] bg-[#FEE2E2] px-3 py-1 rounded-full">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      <div className="p-3.5 sm:p-4.5 flex flex-col gap-2 flex-1">
        <div className="flex items-center gap-1 text-[11px] sm:text-xs text-[#525B54]">
          <span className="truncate">{p.subCategory || p.category}</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden sm:inline whitespace-nowrap truncate">{p.sunlight || p.careLevel}</span>
        </div>

        <Link
          to={`/product/${p.id}`}
          className="text-sm sm:text-[15px] font-semibold text-[#181C18] hover:text-[#1B4332] line-clamp-2 min-h-[2.5rem] sm:min-h-[2.75rem] leading-snug"
        >
          {p.name}
        </Link>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <RatingChip rating={p.rating} count={p.reviewsCount} />
          {p.petFriendly && (
            <span className="text-[10px] font-semibold text-[#1E7E4E] bg-[#E8F1EC] px-2 py-0.5 rounded-full">
              Pet Safe
            </span>
          )}
        </div>

        <div className="mt-auto pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-[#E4E8E5]">
          <Price product={p} />
          <button
            type="button"
            onClick={() => addToCart(p, 1, true)}
            disabled={p.stock === 0}
            className="w-full sm:w-auto text-xs font-semibold px-4 py-2.5 rounded-full bg-[#214F36] text-white hover:bg-[#173D2B] active:bg-[#0E241A] disabled:bg-[#F2F5F3] disabled:text-[#525B54] disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            {p.stock === 0 ? 'Sold Out' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  );
};

export const ProductRail: React.FC<{
  title: string;
  subtitle?: string;
  products: Product[];
  seeAll?: string;
}> = ({ title, subtitle, products, seeAll }) => {
  if (products.length === 0) return null;
  return (
    <section className="py-6">
      <div className="flex items-end justify-between gap-4 mb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#181C18]">{title}</h2>
          {subtitle && <p className="text-sm text-[#525B54] mt-0.5">{subtitle}</p>}
        </div>
        {seeAll && (
          <Link
            to={seeAll}
            className="text-sm font-semibold text-[#1B4332] hover:underline whitespace-nowrap shrink-0"
          >
            View All →
          </Link>
        )}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {products.slice(0, 4).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
};

export const SlideOverCartDrawer: React.FC = () => {
  const {
    isCartDrawerOpen,
    setCartDrawerOpen,
    cart,
    cartTotal,
    cartItemCount,
    updateQuantity,
    removeFromCart,
  } = useNursery();

  if (!isCartDrawerOpen) return null;

  const toFree = Math.max(0, FREE_DELIVERY_ABOVE - cartTotal);
  const pct = Math.min(100, (cartTotal / FREE_DELIVERY_ABOVE) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart Drawer"
    >
      <div
        className="fixed inset-0 bg-black/40 transition-opacity"
        onClick={() => setCartDrawerOpen(false)}
      />
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl border-l border-[#E4E8E5] flex flex-col z-10 animate-slideInRight">
        <div className="px-5 py-4 border-b border-[#E4E8E5] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#1B4332]" />
            <h2 className="text-base font-bold text-[#181C18] tabular-nums">
              Your Cart ({cartItemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close cart drawer"
            className="p-2 rounded-[8px] text-[#525B54] hover:text-[#181C18] hover:bg-[#F2F5F3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <ShoppingBag className="w-12 h-12 text-[#525B54]/40 mb-3" />
            <h3 className="text-base font-semibold text-[#181C18]">Your cart is empty</h3>
            <p className="text-sm text-[#525B54] mt-1 mb-5">
              Explore healthy nursery plants, fruit saplings, and organic vermicompost.
            </p>
            <button
              type="button"
              onClick={() => {
                setCartDrawerOpen(false);
                navigate('/search');
              }}
              className="px-5 py-2.5 rounded-[8px] bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#133124]"
            >
              Browse Plants
            </button>
          </div>
        ) : (
          <>
            <div className="px-5 py-3 bg-[#E8F1EC] border-b border-[#E4E8E5] text-xs text-[#181C18]">
              {toFree > 0 ? (
                <span>
                  Add <strong className="tabular-nums">{inr(toFree)}</strong> more for{' '}
                  <strong>Free Local Delivery</strong>
                </span>
              ) : (
                <span className="font-semibold text-[#1E7E4E]">
                  Unlocked Free Local Delivery in Nagaon
                </span>
              )}
              <div className="h-1.5 bg-white rounded-full mt-1.5 overflow-hidden">
                <div
                  className="h-full bg-[#1E7E4E] transition-all duration-200"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#E4E8E5] px-5">
              {cart.map(({ product: p, quantity }) => {
                const cap = Math.min(p.stock, MAX_QTY_PER_ITEM);
                return (
                  <div key={p.id} className="py-4 flex gap-3.5 items-start">
                    <Link
                      to={`/product/${p.id}`}
                      onClick={() => setCartDrawerOpen(false)}
                      className="shrink-0"
                    >
                      <BotanicalImage
                        src={p.image}
                        alt={p.name}
                        className="w-16 h-16 rounded-[8px] object-cover border border-[#E4E8E5]"
                      />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/product/${p.id}`}
                        onClick={() => setCartDrawerOpen(false)}
                        className="text-sm font-semibold text-[#181C18] hover:text-[#1B4332] line-clamp-1"
                      >
                        {p.name}
                      </Link>
                      <div className="text-xs text-[#525B54]">{p.category}</div>
                      <div className="mt-1 font-bold text-sm text-[#181C18] tabular-nums">
                        {inr(p.price * quantity)}
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#E4E8E5] rounded-[8px] bg-[#FAF9F6]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(p.id, quantity - 1)}
                            aria-label={`Decrease quantity of ${p.name}`}
                            className="p-1.5 text-[#181C18] hover:bg-[#E8F1EC] rounded-l-[8px]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-semibold tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(p.id, quantity + 1)}
                            disabled={quantity >= cap}
                            aria-label={`Increase quantity of ${p.name}`}
                            className="p-1.5 text-[#181C18] hover:bg-[#E8F1EC] rounded-r-[8px] disabled:opacity-40"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(p.id)}
                          aria-label={`Remove ${p.name}`}
                          className="text-xs text-[#525B54] hover:text-[#B91C1C] flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-5 border-t border-[#E4E8E5] bg-[#FAF9F6] space-y-3">
              <div className="flex items-center justify-between text-base font-bold text-[#181C18] tabular-nums">
                <span>Subtotal</span>
                <span>{inr(cartTotal)}</span>
              </div>
              <p className="text-xs text-[#525B54]">
                Shipping &amp; instant UPI payment (9954277057@okbizaxis) calculated at checkout.
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate('/cart');
                  }}
                  className="py-2.5 px-4 rounded-[8px] border border-[#E4E8E5] bg-white text-[#181C18] text-xs font-semibold hover:bg-[#F2F5F3]"
                >
                  View Full Cart
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCartDrawerOpen(false);
                    navigate('/checkout');
                  }}
                  className="py-2.5 px-4 rounded-[8px] bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#133124]"
                >
                  Proceed to Checkout
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export const CustomerAuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    setAuthModalOpen,
    customerUser,
    customerLogin,
    customerGoogleSignIn,
    firebaseUser,
    customerLogout,
  } = useNursery();
  const [name, setName] = useState(customerUser?.name ?? '');
  const [phone, setPhone] = useState(customerUser?.phone ?? '');
  const [address, setAddress] = useState(customerUser?.defaultAddress ?? '');
  const [pincode, setPincode] = useState(customerUser?.defaultPincode ?? '');
  const [err, setErr] = useState('');

  if (!isAuthModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setErr('Please enter your full name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      setErr('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    customerLogin({
      name: name.trim(),
      phone: phone.trim(),
      email: firebaseUser?.email || customerUser?.email || undefined,
      defaultAddress: address.trim() || undefined,
      defaultPincode: pincode.trim() || undefined,
    });
  };

  const handleConnectGoogle = async () => {
    setErr('');
    const res = await customerGoogleSignIn();
    if (res.ok && res.name && !name) {
      setName(res.name);
    } else if (res.error) {
      setErr(res.error);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Customer Account"
    >
      <div className="fixed inset-0 bg-black/50" onClick={() => setAuthModalOpen(false)} />
      <div className="relative bg-white rounded-[12px] border border-[#E4E8E5] max-w-md w-full p-6 shadow-xl z-10 animate-fadeIn">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E4E8E5]">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[#1B4332]" />
            <h2 className="text-base font-bold text-[#181C18]">
              {customerUser ? 'Your Customer Profile' : 'Sign In / Save Delivery Profile'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            className="p-1.5 rounded-[8px] text-[#525B54] hover:text-[#181C18]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {customerUser ? (
          <div className="space-y-4 text-sm">
            <div className="p-3.5 rounded-[8px] bg-[#F2F5F3] space-y-1">
              <div className="font-semibold text-[#181C18]">{customerUser.name}</div>
              <div className="text-xs text-[#525B54] tabular-nums">+91 {customerUser.phone}</div>
              {(customerUser.email || firebaseUser?.email) && (
                <div className="text-xs text-[#1E7E4E] font-medium">
                  {customerUser.email || firebaseUser?.email}
                </div>
              )}
              {customerUser.defaultAddress && (
                <div className="text-xs text-[#525B54] pt-1">{customerUser.defaultAddress}</div>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setAuthModalOpen(false);
                  navigate('/orders');
                }}
                className="w-full py-2.5 px-4 rounded-[8px] bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#133124]"
              >
                View My Orders
              </button>
              <button
                type="button"
                onClick={() => {
                  customerLogout();
                  setAuthModalOpen(false);
                }}
                className="w-full py-2.5 px-4 rounded-[8px] border border-[#E4E8E5] text-[#B91C1C] text-xs font-semibold hover:bg-[#FEE2E2]/40"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
            <p className="text-xs text-[#525B54]">
              Save your details for faster checkout, Razorpay prefill, and instant order tracking.
            </p>
            <button
              type="button"
              onClick={handleConnectGoogle}
              className="w-full py-2 px-3 rounded-[8px] border border-[#E4E8E5] bg-[#FAF9F6] hover:bg-[#F2F5F3] text-xs font-semibold text-[#181C18] flex items-center justify-center gap-2"
            >
              <span>
                {firebaseUser
                  ? `Connected Google Account (${firebaseUser.email})`
                  : 'Connect Google Account (Cloud Order Sync)'}
              </span>
            </button>
            <div>
              <label className="block text-xs font-semibold text-[#181C18] mb-1">Full Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErr('');
                }}
                placeholder="e.g. Pranab Saikia"
                className="w-full px-3 py-2 rounded-[8px] border border-[#E4E8E5] text-sm focus:border-[#1B4332] focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#181C18] mb-1">
                10-Digit Mobile Number *
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                  setErr('');
                }}
                placeholder="9864012345"
                className="w-full px-3 py-2 rounded-[8px] border border-[#E4E8E5] text-sm tabular-nums focus:border-[#1B4332] focus:outline-none"
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-[#181C18] mb-1">
                  Default Address (optional)
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House no., street, town"
                  className="w-full px-3 py-2 rounded-[8px] border border-[#E4E8E5] text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#181C18] mb-1">PIN Code</label>
                <input
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="782002"
                  className="w-full px-3 py-2 rounded-[8px] border border-[#E4E8E5] text-sm tabular-nums focus:border-[#1B4332] focus:outline-none"
                />
              </div>
            </div>
            {err && <p className="text-xs text-[#B91C1C]">{err}</p>}
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-[8px] bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#133124]"
            >
              Save Profile &amp; Sign In
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const Toasts: React.FC = () => {
  const { toasts, dismissToast } = useNursery();
  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 w-[92vw] max-w-sm"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-fadeIn bg-[#181C18] text-white rounded-[8px] shadow-xl px-4 py-3 text-sm flex items-center gap-3"
        >
          <span className="flex-1">{t.message}</span>
          {t.actionTo && (
            <Link
              to={t.actionTo}
              onClick={() => dismissToast(t.id)}
              className="font-semibold text-[#E8F1EC] underline whitespace-nowrap"
            >
              {t.actionLabel}
            </Link>
          )}
          <button
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss"
            className="text-white/60 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const Breadcrumbs: React.FC<{ items: { label: string; to?: string }[] }> = ({ items }) => (
  <nav
    aria-label="Breadcrumb"
    className="text-xs text-[#525B54] flex flex-wrap items-center gap-1.5 mb-4"
  >
    {items.map((it, i) => (
      <React.Fragment key={i}>
        {i > 0 && <span aria-hidden="true">/</span>}
        {it.to ? (
          <Link to={it.to} className="hover:text-[#1B4332] hover:underline">
            {it.label}
          </Link>
        ) : (
          <span className="text-[#181C18] font-medium">{it.label}</span>
        )}
      </React.Fragment>
    ))}
  </nav>
);
