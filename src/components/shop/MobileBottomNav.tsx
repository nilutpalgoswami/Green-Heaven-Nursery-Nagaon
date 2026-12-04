import React from 'react';
import { Home, Package, ShoppingBag, Sprout, User } from 'lucide-react';
import { useNursery } from '../../context/NurseryContext';
import { Link, useRoute } from '../../lib/router';

export const MobileBottomNav: React.FC = () => {
  const route = useRoute();
  const { cartItemCount, setCartDrawerOpen, customerUser, setAuthModalOpen } = useNursery();
  const [page] = route.path;

  // Hide on pages that have their own sticky bottom CTA bar (product, cart, checkout, seller)
  if (page === 'product' || page === 'cart' || page === 'checkout' || page === 'seller') {
    return null;
  }

  const isHome = !page || page === '';
  const isShop = page === 'search' || page === 'shop';
  const isOrders = page === 'orders' || page === 'order';

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E4E8E5] shadow-[0_-2px_10px_rgba(0,0,0,0.04)]"
    >
      <div className="grid grid-cols-5 h-14 max-w-md mx-auto">
        <Link
          to="/"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            isHome ? 'text-[#348E38]' : 'text-[#525368] hover:text-[#0F4229]'
          }`}
        >
          <Home className={`w-4 h-4 ${isHome ? 'stroke-[2.5]' : ''}`} />
          <span>Home</span>
        </Link>

        <Link
          to="/search"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            isShop ? 'text-[#348E38]' : 'text-[#525368] hover:text-[#0F4229]'
          }`}
        >
          <Sprout className={`w-4 h-4 ${isShop ? 'stroke-[2.5]' : ''}`} />
          <span>Plants</span>
        </Link>

        <button
          type="button"
          onClick={() => setCartDrawerOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[#525368] hover:text-[#0F4229] transition-colors"
        >
          <div className="relative">
            <ShoppingBag className="w-4 h-4" />
            {cartItemCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#348E38] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {cartItemCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </button>

        <Link
          to="/orders"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            isOrders ? 'text-[#348E38]' : 'text-[#525368] hover:text-[#0F4229]'
          }`}
        >
          <Package className={`w-4 h-4 ${isOrders ? 'stroke-[2.5]' : ''}`} />
          <span>Orders</span>
        </Link>

        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            customerUser ? 'text-[#348E38]' : 'text-[#525368] hover:text-[#0F4229]'
          }`}
        >
          <User className="w-4 h-4" />
          <span className="truncate max-w-[64px]">
            {customerUser ? customerUser.name.split(' ')[0] : 'Sign In'}
          </span>
        </button>
      </div>
    </nav>
  );
};
