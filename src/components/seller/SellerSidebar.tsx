import React from 'react';
import { useNursery } from '../../context/NurseryContext';
import { 
  LayoutDashboard, 
  Package, 
  Sprout, 
  Printer, 
  Store, 
  Settings, 
  Leaf, 
  Bell, 
  Clock, 
  CheckCircle2,
  TrendingUp
} from 'lucide-react';

export type SellerTab = 'overview' | 'orders' | 'catalog' | 'labels' | 'settings';

export const SellerSidebar: React.FC<{
  currentTab: SellerTab;
  setCurrentTab: (tab: SellerTab) => void;
}> = ({ currentTab, setCurrentTab }) => {
  const {
    setMode,
    sellerLogout,
    pendingOrdersCount,
    readyToShipCount,
    allSellerProducts,
    firebaseUser,
  } = useNursery();

  const lowStockCount = allSellerProducts.filter((p) => p.stock < 10).length;

  return (
    <aside className="w-64 bg-[#0B1E14] text-white flex flex-col shrink-0 border-r border-[#1B4332] min-h-[calc(100vh-57px)]">
      {/* Admin Branding Header */}
      <div className="p-5 border-b border-[#1B4332]/80 bg-[#07160E]">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-stone-950 flex items-center justify-center font-bold shadow-md">
            <LayoutDashboard className="w-5 h-5 text-stone-950" />
          </div>
          <div>
            <h2 className="font-bold text-sm text-stone-100 tracking-tight leading-none">
              Green Heaven
            </h2>
            <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">
              Seller Hub • Nagaon
            </span>
          </div>
        </div>

        {/* Status indicator */}
        <div className="mt-3 flex items-center justify-between bg-black/40 px-3 py-1.5 rounded-lg border border-emerald-900/60 text-[11px]">
          <span className="text-emerald-300 font-medium">Storefront Active</span>
          <span className="text-stone-400 font-mono text-[10px]">Kawaimari</span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-3 space-y-1.5">
        <button
          onClick={() => setCurrentTab('overview')}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
            currentTab === 'overview'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-stone-300 hover:text-white hover:bg-white/5'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <TrendingUp className="w-4 h-4 text-amber-300" />
            <span>Home Overview</span>
          </div>
        </button>

        <button
          onClick={() => setCurrentTab('orders')}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
            currentTab === 'orders'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-stone-300 hover:text-white hover:bg-white/5'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Package className="w-4 h-4 text-amber-300" />
            <span>Order Management</span>
          </div>
          {pendingOrdersCount > 0 && (
            <span className="bg-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
              {pendingOrdersCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setCurrentTab('catalog')}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
            currentTab === 'catalog'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-stone-300 hover:text-white hover:bg-white/5'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Sprout className="w-4 h-4 text-emerald-300" />
            <span>Catalog & Inventory</span>
          </div>
          {lowStockCount > 0 && (
            <span className="bg-amber-400 text-stone-900 text-[10px] font-bold px-1.5 py-0.2 rounded-full" title="Low stock items">
              {lowStockCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setCurrentTab('labels')}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
            currentTab === 'labels'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-stone-300 hover:text-white hover:bg-white/5'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Printer className="w-4 h-4 text-sky-300" />
            <span>Packaging & Labels</span>
          </div>
          {readyToShipCount > 0 && (
            <span className="bg-sky-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
              {readyToShipCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setCurrentTab('settings')}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
            currentTab === 'settings'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-stone-300 hover:text-white hover:bg-white/5'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Settings className="w-4 h-4 text-stone-400" />
            <span>Nursery Profile</span>
          </div>
        </button>
      </nav>

      {/* Footer: Quick toggle back to Customer Storefront */}
      <div className="p-4 border-t border-[#1B4332]/80 bg-[#07160E] space-y-2">
        <div className="text-[11px] text-stone-400 leading-snug truncate">
          {firebaseUser?.email ? `Signed in: ${firebaseUser.email}` : 'Signed in as seller'}
        </div>

        <button
          type="button"
          onClick={() => setMode('storefront')}
          className="w-full py-2.5 px-3 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
        >
          <Store className="w-4 h-4 text-emerald-300" />
          <span>View Customer Storefront</span>
        </button>
        <button
          type="button"
          onClick={() => void sellerLogout()}
          className="w-full py-2 text-[11px] text-stone-400 hover:text-white"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
};
