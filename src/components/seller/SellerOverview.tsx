import React from 'react';
import { useNursery } from '../../context/NurseryContext';
import {
  Eye,
  IndianRupee,
  Package,
  Clock,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Sprout,
  Plus,
  FileEdit,
  Boxes,
  PackageX,
} from 'lucide-react';
import { SellerTab } from './SellerSidebar';
import { fmtDate } from '../../lib/format';

export const SellerOverview: React.FC<{
  onNavigateTab: (tab: SellerTab) => void;
}> = ({ onNavigateTab }) => {
  const {
    deliveredCount,
    totalSales,
    activeOrdersCount,
    pendingOrdersCount,
    readyToShipCount,
    shippedCount,
    cancelledCount,
    orders,
    allSellerProducts,
    acceptOrder,
  } = useNursery();

  const nonCancelledOrders = orders.filter((o) => o.status !== 'Cancelled');
  const avgOrderValue =
    nonCancelledOrders.length > 0
      ? Math.round(totalSales / nonCancelledOrders.length)
      : 0;

  // Phase 3 Catalogue Stats
  const totalProductsCount = allSellerProducts.length;
  const publishedProductsCount = allSellerProducts.filter((p) => p.status !== 'draft').length;
  const draftProductsCount = allSellerProducts.filter((p) => p.status === 'draft').length;
  const totalAvailableStock = allSellerProducts.reduce((sum, p) => sum + Math.max(0, p.stock), 0);
  const outOfStockCount = allSellerProducts.filter(
    (p) => p.stock === 0 || p.isAvailable === false
  ).length;
  const lowStockProducts = allSellerProducts.filter((p) => p.stock > 0 && p.stock < 10);

  // Recent catalogue activity (sorted by updatedAt or createdAt)
  const recentCatalogueActivity = [...allSellerProducts]
    .sort((a, b) => {
      const tA = a.updatedAt || a.createdAt || '';
      const tB = b.updatedAt || b.createdAt || '';
      return tB.localeCompare(tA);
    })
    .slice(0, 4);

  const pendingOrders = orders.filter((o) => o.status === 'Pending');

  return (
    <div className="space-y-6">
      {/* Top Banner Notice */}
      <div className="bg-white border border-[#E4E8E5] p-4 rounded-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#181C18]">
            Green Heaven Nursery Seller Hub
          </h3>
          <p className="text-xs text-[#525B54] mt-0.5">
            Kawaimari, Haibargaon, Nagaon-782002 · Merchant UPI: 9954277057@okbizaxis
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('catalog')}
            className="w-full sm:w-auto justify-center px-3.5 py-2.5 bg-[#1B4332] text-white rounded-[8px] text-xs font-semibold hover:bg-[#133124] flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Plant to Catalog</span>
          </button>
        </div>
      </div>

      {/* Catalogue Overview KPI Grid (Phase 3 Requirement) */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-bold text-sm text-stone-900">
            Live Cloud Product Catalogue Summary
          </h4>
          <button
            type="button"
            onClick={() => onNavigateTab('catalog')}
            className="text-xs font-bold text-[#1B4332] hover:underline flex items-center gap-1"
          >
            <span>Open Catalogue Manager</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div
            onClick={() => onNavigateTab('catalog')}
            className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs cursor-pointer hover:border-[#1B4332] transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Total Products
              </span>
              <Sprout className="w-4 h-4 text-[#1B4332]" />
            </div>
            <div className="font-bold text-2xl text-stone-900 mt-1.5 tabular-nums">
              {totalProductsCount}
            </div>
            <div className="text-[11px] text-stone-500 mt-0.5">In cloud database</div>
          </div>

          <div
            onClick={() => onNavigateTab('catalog')}
            className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs cursor-pointer hover:border-emerald-600 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Published
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="font-bold text-2xl text-emerald-700 mt-1.5 tabular-nums">
              {publishedProductsCount}
            </div>
            <div className="text-[11px] text-emerald-700 mt-0.5">Live on storefront</div>
          </div>

          <div
            onClick={() => onNavigateTab('catalog')}
            className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs cursor-pointer hover:border-amber-600 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Drafts
              </span>
              <FileEdit className="w-4 h-4 text-amber-600" />
            </div>
            <div className="font-bold text-2xl text-amber-600 mt-1.5 tabular-nums">
              {draftProductsCount}
            </div>
            <div className="text-[11px] text-stone-500 mt-0.5">Hidden from public</div>
          </div>

          <div
            onClick={() => onNavigateTab('catalog')}
            className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs cursor-pointer hover:border-sky-600 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Available Stock
              </span>
              <Boxes className="w-4 h-4 text-sky-600" />
            </div>
            <div className="font-bold text-2xl text-stone-900 mt-1.5 tabular-nums">
              {totalAvailableStock}
            </div>
            <div className="text-[11px] text-stone-500 mt-0.5">Total units ready</div>
          </div>

          <div
            onClick={() => onNavigateTab('catalog')}
            className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs cursor-pointer hover:border-rose-600 transition-colors col-span-2 sm:col-span-1"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Out of Stock
              </span>
              <PackageX className="w-4 h-4 text-rose-600" />
            </div>
            <div className="font-bold text-2xl text-rose-600 mt-1.5 tabular-nums">
              {outOfStockCount}
            </div>
            <div className="text-[11px] text-stone-500 mt-0.5">Needs restocking</div>
          </div>
        </div>
      </div>

      {/* Order & Sales KPI Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Delivered
            </span>
            <div className="font-serif font-bold text-2xl sm:text-3xl text-stone-900 mt-1 tabular-nums">
              {deliveredCount}
            </div>
            <div className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1 mt-1">
              <TrendingUp className="w-3 h-3" />
              <span>Completed orders</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <Eye className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Total Sales
            </span>
            <div className="font-serif font-bold text-2xl sm:text-3xl text-emerald-800 mt-1 tabular-nums">
              ₹{totalSales.toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-stone-500 mt-1">
              {nonCancelledOrders.length} confirmed orders
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Active Orders
            </span>
            <div className="font-serif font-bold text-2xl sm:text-3xl text-amber-600 mt-1 tabular-nums">
              {activeOrdersCount}
            </div>
            <div className="text-[11px] text-amber-700 font-semibold mt-1">
              {pendingOrdersCount} pending action
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Avg Order Value
            </span>
            <div className="font-serif font-bold text-2xl sm:text-3xl text-stone-900 mt-1 tabular-nums">
              ₹{avgOrderValue}
            </div>
            <div className="text-[11px] text-stone-500 mt-1">
              Nagaon &amp; Assam dispatches
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Order Status Pipeline Breakdown */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
        <h4 className="font-bold text-sm text-stone-900 mb-3">
          Order Processing Pipeline
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div
            onClick={() => onNavigateTab('orders')}
            className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer hover:bg-amber-100 transition-colors"
          >
            <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
              Pending
            </span>
            <div className="font-bold text-2xl text-amber-600 my-1 tabular-nums">
              {pendingOrdersCount}
            </div>
            <span className="text-[10px] text-amber-700">Needs action</span>
          </div>

          <div
            onClick={() => onNavigateTab('orders')}
            className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 cursor-pointer hover:bg-sky-100 transition-colors"
          >
            <span className="text-[11px] font-bold text-sky-800 uppercase tracking-wider block">
              Ready to Ship
            </span>
            <div className="font-bold text-2xl text-sky-600 my-1 tabular-nums">
              {readyToShipCount}
            </div>
            <span className="text-[10px] text-sky-700">Need label</span>
          </div>

          <div
            onClick={() => onNavigateTab('orders')}
            className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 cursor-pointer hover:bg-emerald-100 transition-colors"
          >
            <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">
              Shipped
            </span>
            <div className="font-bold text-2xl text-emerald-600 my-1 tabular-nums">
              {shippedCount}
            </div>
            <span className="text-[10px] text-emerald-700">In transit</span>
          </div>

          <div
            onClick={() => onNavigateTab('orders')}
            className="p-3 rounded-xl bg-stone-100 border border-stone-200 cursor-pointer hover:bg-stone-200 transition-colors"
          >
            <span className="text-[11px] font-bold text-stone-700 uppercase tracking-wider block">
              Cancelled
            </span>
            <div className="font-bold text-2xl text-stone-600 my-1 tabular-nums">
              {cancelledCount}
            </div>
            <span className="text-[10px] text-stone-500">Archived</span>
          </div>
        </div>
      </div>

      {/* Three Panels: Recent Catalogue Activity, Urgent Pending Orders, Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Catalogue Activity */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Sprout className="w-4 h-4 text-emerald-600" />
                <h4 className="font-bold text-sm text-stone-900">
                  Recent Catalogue Activity
                </h4>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('catalog')}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
              >
                <span>Edit</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-2.5">
              {recentCatalogueActivity.map((plant) => (
                <div
                  key={plant.id}
                  onClick={() => onNavigateTab('catalog')}
                  className="p-2.5 rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200 flex items-center justify-between gap-2.5 text-xs cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={plant.image}
                      alt={plant.name}
                      className="w-10 h-10 rounded-lg object-cover border border-stone-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-stone-900 truncate">
                        {plant.name}
                      </div>
                      <div className="text-[11px] text-stone-500 truncate">
                        ₹{plant.price} · Stock: {plant.stock}
                        {plant.updatedAt ? ` · ${fmtDate(plant.updatedAt)}` : ''}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      plant.status === 'draft'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {plant.status === 'draft' ? 'Draft' : 'Published'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Urgent Pending Orders */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                <h4 className="font-bold text-sm text-stone-900">
                  New Pending Orders
                </h4>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('orders')}
                className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1"
              >
                <span>View All ({pendingOrdersCount})</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {pendingOrders.length === 0 ? (
              <div className="text-center py-8 text-stone-400 text-xs">
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
                <span>All orders processed! No pending actions.</span>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingOrders.slice(0, 4).map((order) => (
                  <div
                    key={order.id}
                    className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-stone-900 flex items-center gap-2 truncate">
                        <span>{order.id}</span>
                        <span className="text-stone-400 font-normal">•</span>
                        <span className="truncate">{order.customerName}</span>
                      </div>
                      <div className="text-stone-500 text-[11px] mt-0.5">
                        {order.items.length} items • ₹{order.total} • {order.deliveryType.split(' ')[0]}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => acceptOrder(order.id)}
                      className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-xs shrink-0 shadow-xs"
                    >
                      Accept
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Low Stock Watchlist */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <h4 className="font-bold text-sm text-stone-900">
                  Low Stock Alerts ({lowStockProducts.length + outOfStockCount})
                </h4>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('catalog')}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
              >
                <span>Restock</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {lowStockProducts.length === 0 && outOfStockCount === 0 ? (
              <div className="text-center py-8 text-stone-400 text-xs">
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
                <span>All nursery plant stocks are healthy!</span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {[...allSellerProducts.filter((p) => p.stock === 0), ...lowStockProducts]
                  .slice(0, 4)
                  .map((plant) => (
                    <div
                      key={plant.id}
                      className="p-2.5 rounded-xl bg-amber-50/50 border border-amber-200 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={plant.image}
                          alt={plant.name}
                          className="w-10 h-10 rounded-lg object-cover border border-amber-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-stone-900 truncate">
                            {plant.name}
                          </div>
                          <div className="text-[11px] text-stone-500 truncate">
                            {plant.category}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`inline-block px-2 py-0.5 rounded font-bold text-[11px] ${
                            plant.stock === 0
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-200 text-amber-900'
                          }`}
                        >
                          {plant.stock === 0 ? 'Out of stock' : `${plant.stock} left`}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
