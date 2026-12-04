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
  Truck, 
  Plus 
} from 'lucide-react';
import { SellerTab } from './SellerSidebar';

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
    products,
    acceptOrder,
  } = useNursery();

  const nonCancelledOrders = orders.filter((o) => o.status !== 'Cancelled');
  const avgOrderValue =
    nonCancelledOrders.length > 0
      ? Math.round(totalSales / nonCancelledOrders.length)
      : 0;

  const pendingOrders = orders.filter((o) => o.status === 'Pending');
  const lowStockProducts = products.filter((p) => p.stock < 10);

  return (
    <div className="space-y-6">
      {/* Top Banner Notice */}
      <div className="bg-white border border-[#E4E8E5] p-4 rounded-[12px] flex items-center justify-between">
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
            onClick={() => onNavigateTab('catalog')}
            className="px-3.5 py-2 bg-[#1B4332] text-white rounded-[8px] text-xs font-semibold hover:bg-[#133124] flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Plant to Catalog</span>
          </button>
        </div>
      </div>

      {/* 3 Core Visual Widgets required by prompt: Daily Views, Total Sales, Active Orders + AOV */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Widget 1: Daily Views */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Delivered
            </span>
            <div className="font-serif font-bold text-2xl sm:text-3xl text-stone-900 mt-1">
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

        {/* Widget 2: Total Sales */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Total Sales
            </span>
            <div className="font-serif font-bold text-2xl sm:text-3xl text-emerald-800 mt-1">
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

        {/* Widget 3: Active Orders */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Active Orders
            </span>
            <div className="font-serif font-bold text-2xl sm:text-3xl text-amber-600 mt-1">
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

        {/* Widget 4: Average Order Value (AOV) */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Avg Order Value
            </span>
            <div className="font-serif font-bold text-2xl sm:text-3xl text-stone-900 mt-1">
              ₹{avgOrderValue}
            </div>
            <div className="text-[11px] text-stone-500 mt-1">
              Nagaon & Assam dispatches
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Order Status Pipeline Breakdown */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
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
            <div className="font-bold text-2xl text-amber-600 my-1">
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
            <div className="font-bold text-2xl text-sky-600 my-1">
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
            <div className="font-bold text-2xl text-emerald-600 my-1">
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
            <div className="font-bold text-2xl text-stone-600 my-1">
              {cancelledCount}
            </div>
            <span className="text-[10px] text-stone-500">Archived</span>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Urgent Pending Actions & Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Urgent Pending Orders */}
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                <h4 className="font-bold text-sm text-stone-900">
                  New Pending Orders
                </h4>
              </div>
              <button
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
                {pendingOrders.slice(0, 3).map((order) => (
                  <div
                    key={order.id}
                    className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-stone-900 flex items-center gap-2">
                        <span>{order.id}</span>
                        <span className="text-stone-400 font-normal">•</span>
                        <span>{order.customerName}</span>
                      </div>
                      <div className="text-stone-500 text-[11px] mt-0.5">
                        {order.items.length} items • ₹{order.total} • {order.deliveryType.split(' ')[0]}
                      </div>
                    </div>

                    <button
                      onClick={() => acceptOrder(order.id)}
                      className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-xs shrink-0 shadow-sm"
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
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <h4 className="font-bold text-sm text-stone-900">
                  Low Stock Inventory Alerts
                </h4>
              </div>
              <button
                onClick={() => onNavigateTab('catalog')}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
              >
                <span>Manage Inventory</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {lowStockProducts.length === 0 ? (
              <div className="text-center py-8 text-stone-400 text-xs">
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500" />
                <span>All nursery plant stocks are healthy!</span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {lowStockProducts.slice(0, 3).map((plant) => (
                  <div
                    key={plant.id}
                    className="p-2.5 rounded-xl bg-amber-50/50 border border-amber-200 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={plant.image}
                        alt={plant.name}
                        className="w-10 h-10 rounded-lg object-cover border border-amber-200"
                      />
                      <div>
                        <div className="font-bold text-stone-900 truncate max-w-[180px]">
                          {plant.name}
                        </div>
                        <div className="text-[11px] text-stone-500">
                          {plant.category}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="inline-block px-2 py-0.5 rounded font-bold text-[11px] bg-amber-200 text-amber-900">
                        {plant.stock} remaining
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
