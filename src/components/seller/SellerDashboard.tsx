import React, { useState } from 'react';
import { useNursery } from '../../context/NurseryContext';
import { SellerSidebar, SellerTab } from './SellerSidebar';
import { SellerOverview } from './SellerOverview';
import { SellerOrders } from './SellerOrders';
import { SellerCatalog } from './SellerCatalog';
import { SellerSettings } from './SellerSettings';
import { 
  Store, 
  Menu, 
  X, 
  Bell, 
  Search, 
  Plus, 
  Leaf,
  Sprout, 
  ShieldCheck, 
  ExternalLink 
} from 'lucide-react';

export const SellerDashboard: React.FC = () => {
  const { setMode, pendingOrdersCount, orders, firebaseUser, seedInitialCatalogToCloud } = useNursery();
  const [isSeedingCatalog, setIsSeedingCatalog] = useState(false);
  const isOwnerAdmin = firebaseUser?.email?.trim().toLowerCase() === 'abhiraj48411@gmail.com' && firebaseUser.emailVerified;

  const handleSeedCatalog = async () => {
    setIsSeedingCatalog(true);
    try {
      await seedInitialCatalogToCloud();
    } finally {
      setIsSeedingCatalog(false);
    }
  };
  const [currentTab, setCurrentTab] = useState<SellerTab>('overview');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F4F1EB] text-stone-900 flex flex-col font-sans">
      {/* Admin Top App Bar */}
      <header className="bg-[#0F291E] text-white px-4 py-3 border-b border-[#1B4332] flex items-center justify-between sticky top-0 z-30 shadow-md">
        <div className="flex items-center gap-3">
          {/* Mobile hamburger */}
          <button
            onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            className="md:hidden p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
          >
            {isMobileSidebarOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>

          <div className="flex items-center gap-2">
            <span className="font-serif font-bold text-base sm:text-lg text-amber-400">
              Green Heaven
            </span>
            <span className="text-xs bg-amber-500/20 text-amber-300 font-bold px-2 py-0.5 rounded border border-amber-400/30 uppercase tracking-wider text-[10px]">
              Owner Workspace
            </span>
          </div>
        </div>

        {/* Right Admin Utilities */}
        <div className="flex items-center gap-3">
          {isOwnerAdmin && (
            <button
              type="button"
              onClick={() => void handleSeedCatalog()}
              disabled={isSeedingCatalog}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-[#092416] text-xs font-extrabold shadow-sm transition-colors"
            >
              {isSeedingCatalog ? <span className="animate-spin">⟳</span> : <Sprout className="w-4 h-4" />}
              <span>{isSeedingCatalog ? 'Seeding Plants…' : 'Seed Default Nursery Plants'}</span>
            </button>
          )}
          {pendingOrdersCount > 0 && (
            <button
              onClick={() => setCurrentTab('orders')}
              className="flex items-center gap-1.5 bg-rose-500/20 text-rose-200 border border-rose-500/40 px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{pendingOrdersCount} New Orders</span>
            </button>
          )}

          <button
            onClick={() => setMode('storefront')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2D6A4F] hover:bg-[#3b8c68] text-white rounded-xl text-xs font-bold transition-all shadow-sm"
          >
            <Store className="w-3.5 h-3.5 text-emerald-200" />
            <span className="hidden sm:inline">Switch to</span> Storefront
          </button>
        </div>
      </header>

      {/* Main Layout Container */}
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <div className="hidden md:block">
          <SellerSidebar
            currentTab={currentTab}
            setCurrentTab={setCurrentTab}
          />
        </div>

        {/* Mobile Slide-over Sidebar */}
        {isMobileSidebarOpen && (
          <div className="fixed inset-0 z-40 md:hidden flex">
            <div
              onClick={() => setIsMobileSidebarOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />
            <div className="relative w-64 bg-[#0B1E14] h-full shadow-2xl flex flex-col">
              <SellerSidebar
                currentTab={currentTab}
                setCurrentTab={(tab) => {
                  setCurrentTab(tab);
                  setIsMobileSidebarOpen(false);
                }}
              />
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto">
            {currentTab === 'overview' && (
              <SellerOverview onNavigateTab={setCurrentTab} />
            )}
            {currentTab === 'orders' && <SellerOrders key="orders" />}
            {currentTab === 'catalog' && <SellerCatalog />}
            {currentTab === 'labels' && <SellerOrders key="labels" initialTab="Ready to Ship" />}
            {currentTab === 'settings' && <SellerSettings />}
          </div>
        </main>
      </div>
    </div>
  );
};
