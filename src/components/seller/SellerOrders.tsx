import React, { useState } from 'react';
import { useNursery } from '../../context/NurseryContext';
import { Order, OrderStatus } from '../../types/nursery';
import { ShippingLabelModal } from './ShippingLabelModal';
import { 
  Search, 
  Check, 
  X, 
  Printer, 
  Truck, 
  ChevronDown, 
  ChevronUp, 
  Eye, 
  Clock, 
  Package, 
  AlertCircle,
  Phone,
  MapPin,
  QrCode,
  CheckCircle2
} from 'lucide-react';

export const SellerOrders: React.FC<{ initialTab?: OrderStatus }> = ({ initialTab = 'Pending' }) => {
  const {
    orders,
    acceptOrder,
    cancelOrder,
    markOrderShipped,
    markOrderDelivered,
    pendingOrdersCount,
    readyToShipCount,
    shippedCount,
    deliveredCount,
    cancelledCount,
  } = useNursery();

  const [activeTab, setActiveTab] = useState<OrderStatus>(initialTab);
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | 'PAID' | 'PENDING' | 'FAILED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [selectedLabelOrder, setSelectedLabelOrder] = useState<Order | null>(null);

  // Cancellation modal state
  const [cancelModalOrderId, setCancelModalOrderId] = useState<string | null>(null);
  const [cancelReasonText, setCancelReasonText] = useState('Out of stock in nursery');

  // Filter orders by active lifecycle tab, payment status, and search query
  const filteredOrders = orders.filter((o) => {
    const matchesTab = o.status === activeTab;
    const matchesPayment =
      paymentFilter === 'ALL' || (o.paymentStatus || 'PENDING') === paymentFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      q === '' ||
      o.id.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.includes(q) ||
      o.customerAddress.toLowerCase().includes(q) ||
      (o.razorpayOrderId && o.razorpayOrderId.toLowerCase().includes(q)) ||
      (o.razorpayPaymentId && o.razorpayPaymentId.toLowerCase().includes(q));
    return matchesTab && matchesPayment && matchesQuery;
  });

  const handleConfirmCancel = () => {
    if (cancelModalOrderId) {
      cancelOrder(cancelModalOrderId, cancelReasonText);
      setCancelModalOrderId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar with Search & Payment Status Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
        <div>
          <h3 className="font-bold text-base text-stone-900">
            Order Management System (Razorpay &amp; UPI)
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            View verified paid orders, customer details, Razorpay transaction IDs, and dispatch status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by payment status"
            value={paymentFilter}
            onChange={(e) =>
              setPaymentFilter(e.target.value as 'ALL' | 'PAID' | 'PENDING' | 'FAILED')
            }
            className="px-3 py-2 text-xs font-semibold bg-stone-50 border border-stone-200 rounded-xl text-stone-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          >
            <option value="ALL">All Payment Statuses</option>
            <option value="PAID">Paid (Verified) Only</option>
            <option value="PENDING">Payment Pending</option>
            <option value="FAILED">Payment Failed</option>
          </select>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Search Order, Razorpay ID, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>
        </div>
      </div>

      {/* Meesho/Flipkart Style Lifecycle Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200 overflow-x-auto pb-1 no-scrollbar">
        <button
          onClick={() => setActiveTab('Pending')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all border-b-2 -mb-[2px] ${
            activeTab === 'Pending'
              ? 'border-amber-600 text-amber-600 bg-amber-50/50'
              : 'border-transparent text-stone-600 hover:text-stone-900 hover:bg-stone-50'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Pending Action</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              activeTab === 'Pending'
                ? 'bg-amber-600 text-white'
                : 'bg-stone-200 text-stone-700'
            }`}
          >
            {pendingOrdersCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('Ready to Ship')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all border-b-2 -mb-[2px] ${
            activeTab === 'Ready to Ship'
              ? 'border-sky-600 text-sky-600 bg-sky-50/50'
              : 'border-transparent text-stone-600 hover:text-stone-900 hover:bg-stone-50'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Ready to Ship</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              activeTab === 'Ready to Ship'
                ? 'bg-sky-600 text-white'
                : 'bg-stone-200 text-stone-700'
            }`}
          >
            {readyToShipCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('Shipped')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all border-b-2 -mb-[2px] ${
            activeTab === 'Shipped'
              ? 'border-emerald-600 text-emerald-600 bg-emerald-50/50'
              : 'border-transparent text-stone-600 hover:text-stone-900 hover:bg-stone-50'
          }`}
        >
          <Truck className="w-3.5 h-3.5" />
          <span>Out for delivery</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              activeTab === 'Shipped'
                ? 'bg-emerald-600 text-white'
                : 'bg-stone-200 text-stone-700'
            }`}
          >
            {shippedCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('Delivered')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all border-b-2 -mb-[2px] ${
            activeTab === 'Delivered'
              ? 'border-emerald-700 text-emerald-700 bg-emerald-50/50'
              : 'border-transparent text-stone-600 hover:text-stone-900 hover:bg-stone-50'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Delivered</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-200 text-stone-700">{deliveredCount}</span>
        </button>

        <button
          onClick={() => setActiveTab('Cancelled')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold transition-all border-b-2 -mb-[2px] ${
            activeTab === 'Cancelled'
              ? 'border-stone-700 text-stone-800 bg-stone-100'
              : 'border-transparent text-stone-500 hover:text-stone-900 hover:bg-stone-50'
          }`}
        >
          <X className="w-3.5 h-3.5" />
          <span>Cancelled</span>
          <span className="bg-stone-200 text-stone-700 px-2 py-0.5 rounded-full text-[10px] font-bold">
            {cancelledCount}
          </span>
        </button>
      </div>

      {/* Tabular Order List */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-16 px-4">
            <Package className="w-12 h-12 text-stone-300 mx-auto mb-3" />
            <h4 className="font-bold text-sm text-stone-700">
              No orders in &quot;{activeTab}&quot; tab
            </h4>
            <p className="text-xs text-stone-400 mt-1 max-w-sm mx-auto">
              {activeTab === 'Pending'
                ? 'Try placing a test order in the Customer Storefront with UPI payment to see it appear right here.'
                : `Orders will show up here once processed from the preceding stage.`}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-stone-50 text-stone-600 font-bold border-b border-stone-200 uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Order ID &amp; Date</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Fulfillment &amp; Items</th>
                  <th className="py-3 px-4">Total Amount</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredOrders.map((order) => {
                  const isExpanded = expandedOrderId === order.id;

                  return (
                    <React.Fragment key={order.id}>
                      <tr className="hover:bg-stone-50/70 transition-colors">
                        {/* Order ID & Date */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-bold font-mono text-stone-900 text-xs">
                            {order.id}
                          </div>
                          <div className="text-[11px] text-stone-400 mt-0.5">
                            {new Date(order.date).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                          <button
                            onClick={() =>
                              setExpandedOrderId(isExpanded ? null : order.id)
                            }
                            className="text-[11px] text-emerald-700 hover:text-emerald-900 flex items-center gap-0.5 mt-1 font-medium"
                          >
                            <span>{isExpanded ? 'Hide Items' : 'View Items'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        </td>

                        {/* Customer */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-bold text-stone-900">
                            {order.customerName}
                          </div>
                          <div className="text-[11px] text-stone-600 font-mono flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-stone-400" />
                            <span>{order.customerPhone}</span>
                          </div>
                          <div className="text-[11px] text-stone-500 truncate max-w-xs mt-0.5">
                            {order.customerAddress}
                          </div>
                        </td>

                        {/* Items */}
                        <td className="py-3.5 px-4 align-top">
                          <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            {order.deliveryType.split(' ')[0]}
                          </span>
                          <div className="text-xs text-stone-800 mt-1 font-medium">
                            {order.items.reduce((s, i) => s + i.quantity, 0)} saplings ({order.items.length} varieties)
                          </div>
                          <div className="text-[11px] text-stone-500 truncate max-w-[200px]">
                            {order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                          </div>
                        </td>

                        {/* Total Amount */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-bold font-serif text-sm text-[#0F291E]">
                            ₹{order.total}
                          </div>
                          <div className="text-[10px] text-stone-400">
                            Items: ₹{order.subtotal} + Delivery: ₹{order.deliveryFee}
                          </div>
                        </td>

                        {/* Payment Status */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                order.paymentStatus === 'PAID'
                                  ? 'bg-emerald-500'
                                  : order.paymentStatus === 'FAILED'
                                  ? 'bg-rose-500'
                                  : 'bg-amber-500'
                              }`}
                            />
                            <span
                              className={`font-bold text-[11px] ${
                                order.paymentStatus === 'PAID'
                                  ? 'text-emerald-800'
                                  : order.paymentStatus === 'FAILED'
                                  ? 'text-rose-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {order.paymentStatus || 'PENDING'}{' '}
                              {order.paymentStatus === 'PAID' ? '✓' : ''}
                            </span>
                          </div>
                          <div className="text-[10px] text-stone-500 font-mono mt-0.5">
                            Method: {order.paymentMethod}
                          </div>
                          {order.razorpayPaymentId && (
                            <div
                              className="text-[10px] text-stone-600 font-mono truncate max-w-[140px]"
                              title={order.razorpayPaymentId}
                            >
                              PayID: {order.razorpayPaymentId}
                            </div>
                          )}
                          {order.razorpayOrderId && (
                            <div
                              className="text-[10px] text-stone-400 font-mono truncate max-w-[140px]"
                              title={order.razorpayOrderId}
                            >
                              OrdID: {order.razorpayOrderId}
                            </div>
                          )}
                          {order.upiRefNumber && (
                            <div
                              className="text-[10px] text-stone-400 font-mono truncate max-w-[140px]"
                              title={order.upiRefNumber}
                            >
                              UTR: {order.upiRefNumber}
                            </div>
                          )}
                        </td>

                        {/* Actions according to lifecycle */}
                        <td className="py-3.5 px-4 align-top text-right">
                          <div className="flex items-center justify-end gap-2">
                            {/* PENDING TAB: Accept & Cancel */}
                            {order.status === 'Pending' && (
                              <>
                                <button
                                  onClick={() => acceptOrder(order.id)}
                                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-xs flex items-center gap-1 shadow-sm transition-colors"
                                  title="Accept this order and move to Ready to Ship"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Accept</span>
                                </button>
                                <button
                                  onClick={() => setCancelModalOrderId(order.id)}
                                  className="px-2.5 py-1.5 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg font-semibold text-xs transition-colors"
                                  title="Cancel order"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Cancel</span>
                                </button>
                              </>
                            )}

                            {/* READY TO SHIP TAB: Print Label & Mark Shipped */}
                            {order.status === 'Ready to Ship' && (
                              <>
                                <button
                                  onClick={() => setSelectedLabelOrder(order)}
                                  className="px-2.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg font-semibold text-xs flex items-center gap-1 border border-stone-300"
                                  title="Print packaging label"
                                >
                                  <Printer className="w-3.5 h-3.5 text-stone-600" />
                                  <span>Print Label</span>
                                </button>
                                <button
                                  onClick={() => markOrderShipped(order.id)}
                                  className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-bold text-xs flex items-center gap-1 shadow-sm"
                                  title="Mark as dispatched"
                                >
                                  <Truck className="w-3.5 h-3.5" />
                                  <span>Ship</span>
                                </button>
                              </>
                            )}

                            {/* SHIPPED TAB: Tracking details & Mark Delivered */}
                            {order.status === 'Shipped' && (
                              <>
                                <button
                                  onClick={() => setSelectedLabelOrder(order)}
                                  className="px-2 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded text-[11px]"
                                >
                                  Slip
                                </button>
                                <button
                                  onClick={() => markOrderDelivered(order.id)}
                                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold text-xs flex items-center gap-1"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Delivered</span>
                                </button>
                              </>
                            )}

                            {/* CANCELLED TAB: Reason badge */}
                            {order.status === 'Cancelled' && (
                              <div className="text-[11px] text-rose-600 italic">
                                {order.cancelledBy === 'customer' ? '(Customer) ' : ''}
                                {order.cancelReason || 'Cancelled by seller'}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Order Detail Row */}
                      {isExpanded && (
                        <tr className="bg-stone-50/90 border-b border-stone-200">
                          <td colSpan={6} className="p-4">
                            <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-inner grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                              {/* Left: Itemized breakdown */}
                              <div>
                                <h5 className="font-bold text-stone-900 mb-2 uppercase tracking-wider text-[10px]">
                                  Ordered Plants &amp; Varieties
                                </h5>
                                <div className="space-y-2">
                                  {order.items.map((item, idx) => (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between gap-3 p-2 rounded-lg bg-stone-50 border border-stone-100"
                                    >
                                      <div className="flex items-center gap-2">
                                        <img
                                          src={item.image}
                                          alt={item.name}
                                          className="w-9 h-9 rounded-md object-cover border border-stone-200"
                                        />
                                        <div>
                                          <div className="font-semibold text-stone-900">
                                            {item.name}
                                          </div>
                                          <div className="text-[10px] text-stone-500">
                                            ₹{item.price} each × {item.quantity} units
                                          </div>
                                        </div>
                                      </div>
                                      <span className="font-bold text-stone-900 font-mono">
                                        ₹{item.price * item.quantity}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Right: Customer & Delivery Info */}
                              <div className="space-y-3">
                                <div>
                                  <h5 className="font-bold text-stone-900 mb-1 uppercase tracking-wider text-[10px]">
                                    Full Delivery Location
                                  </h5>
                                  <p className="text-stone-700 bg-stone-50 p-2.5 rounded-lg border border-stone-100 font-medium">
                                    {order.customerAddress}
                                  </p>
                                </div>

                                {order.notes && (
                                  <div>
                                    <h5 className="font-bold text-stone-900 mb-1 uppercase tracking-wider text-[10px]">
                                      Customer Special Request
                                    </h5>
                                    <p className="text-amber-800 bg-amber-50/70 p-2 rounded-lg border border-amber-200 italic">
                                      &quot;{order.notes}&quot;
                                    </p>
                                  </div>
                                )}

                                <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-200 space-y-1 font-mono text-[11px] text-stone-700">
                                  <div>
                                    Payment Status:{' '}
                                    <strong
                                      className={
                                        order.paymentStatus === 'PAID'
                                          ? 'text-emerald-700'
                                          : order.paymentStatus === 'FAILED'
                                          ? 'text-rose-700'
                                          : 'text-amber-700'
                                      }
                                    >
                                      {order.paymentStatus || 'PENDING'}
                                    </strong>{' '}
                                    ({order.paymentMethod})
                                  </div>
                                  {order.razorpayOrderId && (
                                    <div>
                                      Razorpay Order ID: <strong>{order.razorpayOrderId}</strong>
                                    </div>
                                  )}
                                  {order.razorpayPaymentId && (
                                    <div>
                                      Razorpay Payment ID:{' '}
                                      <strong>{order.razorpayPaymentId}</strong>
                                    </div>
                                  )}
                                  {order.upiRefNumber && (
                                    <div>
                                      UPI UTR Ref: <strong>{order.upiRefNumber}</strong>
                                    </div>
                                  )}
                                  <div>
                                    Tracking:{' '}
                                    <strong>{order.trackingNumber || 'Unassigned'}</strong>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Cancellation Confirmation Modal */}
      {cancelModalOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-300">
            <h4 className="font-bold text-base text-stone-900 mb-2">
              Cancel Order #{cancelModalOrderId}?
            </h4>
            <p className="text-xs text-stone-600 mb-4">
              Please specify the reason for cancelling this order:
            </p>

            <div className="space-y-2 mb-5">
              {[
                'Out of stock in nursery',
                'Customer requested cancellation',
                'Delivery area outside serviceable zone',
                'Saplings not ready for transplanting',
              ].map((reason) => (
                <label
                  key={reason}
                  className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer p-2 rounded-lg hover:bg-stone-50"
                >
                  <input
                    type="radio"
                    name="cancelReason"
                    checked={cancelReasonText === reason}
                    onChange={() => setCancelReasonText(reason)}
                    className="accent-rose-600"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setCancelModalOrderId(null)}
                className="px-4 py-2 border border-stone-300 rounded-xl text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                Go Back
              </button>
              <button
                onClick={handleConfirmCancel}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shipping / Packaging Label Modal */}
      {selectedLabelOrder && (
        <ShippingLabelModal
          order={selectedLabelOrder}
          onClose={() => setSelectedLabelOrder(null)}
        />
      )}
    </div>
  );
};
