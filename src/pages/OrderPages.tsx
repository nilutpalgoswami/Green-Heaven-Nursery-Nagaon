import React, { useState } from 'react';
import { CheckCircle2, Circle, MessageCircle, PackageSearch, QrCode, XCircle } from 'lucide-react';
import { useNursery } from '../context/NurseryContext';
import { Link, navigate } from '../lib/router';
import { fmtDate, inr } from '../lib/format';
import { Order, OrderStatus } from '../types/nursery';
import { SHOP, STORE_CONFIG, UPI_VPA } from '../config/storeConfig';
import { UpiPaymentPanel } from '../components/shop/UpiPaymentPanel';

const STEPS: OrderStatus[] = ['Pending', 'Ready to Ship', 'Shipped', 'Delivered'];
const LABEL: Record<OrderStatus, string> = {
  Pending: 'Order placed',
  'Ready to Ship': 'Confirmed',
  Shipped: 'Out for delivery',
  Delivered: 'Delivered',
  Cancelled: 'Cancelled',
};
export const statusColor = (s: OrderStatus) =>
  s === 'Delivered'
    ? 'text-[#1E7E4E] bg-[#E8F1EC]'
    : s === 'Cancelled'
    ? 'text-[#B91C1C] bg-[#FEE2E2]'
    : 'text-[#B45309] bg-[#FEF3C7]';

const Timeline: React.FC<{ order: Order }> = ({ order }) => {
  if (order.status === 'Cancelled')
    return (
      <div className="flex items-start gap-3 text-sm text-[#B91C1C]">
        <XCircle className="w-5 h-5 shrink-0" />
        <div>
          <b>Order cancelled</b>
          <div className="text-xs text-[#525B54]">{order.cancelReason}</div>
        </div>
      </div>
    );
  const idx = STEPS.indexOf(order.status);
  return (
    <ol className="space-y-4">
      {STEPS.map((s, i) => {
        const done = i <= idx;
        const at = order.timeline?.find((t) => t.status === s)?.at;
        return (
          <li key={s} className="flex gap-3 items-start">
            {done ? (
              <CheckCircle2 className="w-5 h-5 text-[#1E7E4E] shrink-0" />
            ) : (
              <Circle className="w-5 h-5 text-[#E4E8E5] shrink-0" />
            )}
            <div>
              <div className={`text-sm font-semibold ${done ? 'text-[#181C18]' : 'text-[#525B54]/60'}`}>
                {LABEL[s]}
              </div>
              {at && <div className="text-xs text-[#525B54] tabular-nums">{fmtDate(at, true)}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
};

export const OrderPage: React.FC<{ id: string; placed: boolean }> = ({ id, placed }) => {
  const { orders, cancelOrder, pushToast } = useNursery();
  const o = orders.find((x) => x.id === id);
  const [utr, setUtr] = useState(o?.upiRefNumber ?? '');
  const [showUpiPanel, setShowUpiPanel] = useState(placed);
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (!o)
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center">
        <h1 className="font-bold text-lg text-[#181C18]">Order not found</h1>
        <Link
          to="/orders"
          className="inline-block mt-4 bg-[#1B4332] text-white font-semibold text-sm px-6 py-2.5 rounded-[8px]"
        >
          My Orders
        </Link>
      </div>
    );

  const effectiveUtr = utr || o.upiRefNumber;
  const wa = encodeURIComponent(
    `Hello Green Heaven Nursery, I placed order ${o.id} for ${inr(o.total)} (${o.customerName}).${
      o.paymentMethod === 'UPI'
        ? effectiveUtr
          ? ` Paid via UPI (${UPI_VPA}), UTR Ref: ${effectiveUtr}.`
          : ` Payment method: UPI (${UPI_VPA}). Sharing payment screenshot here.`
        : ''
    }`
  );
  const canCancel = o.status === 'Pending';

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-4 sm:py-6 pb-24 lg:pb-8 space-y-4">
      {placed && (
        <div className="bg-[#E8F1EC] border border-[#1B4332]/20 rounded-[12px] p-5 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-[#1E7E4E] mx-auto" />
          <h1 className="font-bold text-xl text-[#181C18]">Order Placed Successfully!</h1>
          <p className="text-sm text-[#525B54]">
            Thank you, <strong className="text-[#181C18]">{o.customerName}</strong>. We will confirm your order on{' '}
            <strong className="text-[#181C18] tabular-nums">{o.customerPhone}</strong>.
          </p>
          {o.paymentMethod === 'UPI' && (
            <p className="text-xs text-[#1B4332] font-medium">
              If you haven&apos;t completed your UPI payment yet, you can pay below using our Official Google Pay Business QR or send your payment screenshot on WhatsApp.
            </p>
          )}
        </div>
      )}

      <div className="bg-white rounded-[12px] border border-[#E4E8E5] p-4 flex flex-wrap justify-between items-center gap-3">
        <div>
          <div className="text-xs text-[#525B54]">Order ID</div>
          <div className="font-bold text-base text-[#181C18] tabular-nums">{o.id}</div>
          <div className="text-xs text-[#525B54] tabular-nums">{fmtDate(o.date, true)}</div>
        </div>
        <span className={`text-xs font-bold px-3 py-1 rounded-full ${statusColor(o.status)}`}>
          {LABEL[o.status]}
        </span>
      </div>

      {/* UPI Payment Section on Order Page */}
      {o.paymentMethod === 'UPI' && o.status !== 'Cancelled' && (
        <div className="bg-white rounded-[12px] border border-[#E4E8E5] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-sm text-[#181C18] flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-[#1B4332]" />
                <span>UPI Payment ({UPI_VPA})</span>
              </h2>
              <p className="text-xs text-[#525B54] mt-0.5">
                Merchant: {STORE_CONFIG.merchantPayeeName} · Payable: <strong className="tabular-nums text-[#181C18]">{inr(o.total)}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowUpiPanel((v) => !v)}
              className="text-xs font-semibold px-3 py-1.5 rounded-[8px] bg-[#E8F1EC] text-[#1B4332] hover:bg-[#1B4332] hover:text-white transition-colors"
            >
              {showUpiPanel ? 'Hide QR & UPI Options' : 'Show QR & Pay Now'}
            </button>
          </div>

          {showUpiPanel && (
            <UpiPaymentPanel
              total={o.total}
              utr={utr}
              onUtrChange={setUtr}
              orderId={o.id}
            />
          )}
        </div>
      )}

      <div className="bg-white rounded-[12px] border border-[#E4E8E5] p-4">
        <h2 className="font-bold text-sm text-[#181C18] mb-3">Order Status</h2>
        <Timeline order={o} />
        {o.trackingNumber && (
          <p className="text-xs text-[#525B54] mt-3 tabular-nums">
            Tracking: <b className="text-[#181C18]">{o.trackingNumber}</b>
          </p>
        )}
      </div>

      <div className="bg-white rounded-[12px] border border-[#E4E8E5] divide-y divide-[#E4E8E5]">
        {o.items.map((i) => (
          <Link
            key={i.productId}
            to={`/product/${i.productId}`}
            className="flex gap-3 p-4 items-center hover:bg-[#FAF9F6]"
          >
            <img src={i.image} alt="" className="w-14 h-14 rounded-[8px] object-cover border border-[#E4E8E5]" />
            <span className="flex-1 text-sm font-semibold text-[#181C18]">
              {i.name}
              <span className="block text-xs text-[#525B54] font-normal tabular-nums">
                Qty {i.quantity}
              </span>
            </span>
            <span className="font-bold text-sm text-[#181C18] tabular-nums">
              {inr(i.price * i.quantity)}
            </span>
          </Link>
        ))}
        <div className="p-4 text-sm space-y-1.5 tabular-nums">
          <div className="flex justify-between text-[#525B54]">
            <span>Subtotal</span>
            <span>{inr(o.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[#525B54]">
            <span>Delivery</span>
            <span>{o.deliveryFee ? inr(o.deliveryFee) : 'FREE'}</span>
          </div>
          <div className="flex justify-between font-bold text-base text-[#181C18] pt-1.5 border-t border-[#E4E8E5]">
            <span>Total ({o.paymentMethod})</span>
            <span>{inr(o.total)}</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[12px] border border-[#E4E8E5] p-4 text-sm space-y-1">
        <h2 className="font-bold text-[#181C18] mb-1">Delivery Details</h2>
        <p className="text-[#525B54]">{o.deliveryType}</p>
        <p className="text-[#181C18] font-medium tabular-nums">
          {o.customerName} · {o.customerPhone}
        </p>
        <p className="text-[#525B54]">{o.customerAddress}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <a
          href={`https://wa.me/91${SHOP.phone}?text=${wa}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 bg-[#1E7E4E] hover:bg-[#166534] text-white font-semibold text-sm px-5 py-3 rounded-[8px]"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>Send Order / Payment Screenshot on WhatsApp</span>
        </a>

        {canCancel && !confirmCancel && (
          <button
            type="button"
            onClick={() => setConfirmCancel(true)}
            className="border border-[#B91C1C]/40 text-[#B91C1C] font-semibold text-sm px-5 py-3 rounded-[8px] hover:bg-[#FEE2E2]/50"
          >
            Cancel Order
          </button>
        )}

        {canCancel && confirmCancel && (
          <div className="w-full p-3.5 rounded-[8px] bg-[#FEE2E2]/60 border border-[#B91C1C]/30 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#B91C1C]">
              Are you sure you want to cancel order {o.id}?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  cancelOrder(o.id, 'Cancelled by customer', 'customer');
                  setConfirmCancel(false);
                  pushToast({ message: 'Order cancelled' });
                }}
                className="px-3 py-1.5 rounded-[6px] bg-[#B91C1C] text-white text-xs font-semibold"
              >
                Yes, Cancel
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className="px-3 py-1.5 rounded-[6px] bg-white border border-[#E4E8E5] text-xs font-semibold text-[#181C18]"
              >
                Keep Order
              </button>
            </div>
          </div>
        )}

        <Link
          to="/search"
          className="inline-flex items-center justify-center border border-[#E4E8E5] bg-white font-semibold text-sm px-5 py-3 rounded-[8px] text-[#181C18] hover:bg-[#F2F5F3]"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
};

export const MyOrdersPage: React.FC = () => {
  const { orders, myOrderIds } = useNursery();
  const [id, setId] = useState('');
  const [phone, setPhone] = useState('');
  const [err, setErr] = useState('');
  const mine = orders.filter((o) => myOrderIds.includes(o.id));

  const lookup = (e: React.FormEvent) => {
    e.preventDefault();
    const o = orders.find(
      (x) => x.id.toLowerCase() === id.trim().toLowerCase() && x.customerPhone === phone.trim()
    );
    o ? navigate(`/order/${o.id}`) : setErr('No order matches that Order ID and mobile number.');
  };

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-4 sm:py-6 pb-24 lg:pb-8 space-y-4">
      <h1 className="font-bold text-xl sm:text-2xl text-[#181C18]">My Orders</h1>
      {mine.length > 0 ? (
        <div className="bg-white rounded-[12px] border border-[#E4E8E5] divide-y divide-[#E4E8E5]">
          {mine.map((o) => (
            <Link
              key={o.id}
              to={`/order/${o.id}`}
              className="flex items-center gap-3 p-4 hover:bg-[#FAF9F6]"
            >
              <img
                src={o.items[0].image}
                alt=""
                className="w-14 h-14 rounded-[8px] object-cover border border-[#E4E8E5]"
              />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-[#181C18] truncate">
                  {o.items[0].name}
                  {o.items.length > 1 && ` +${o.items.length - 1} more`}
                </div>
                <div className="text-xs text-[#525B54] tabular-nums">
                  {o.id} · {fmtDate(o.date)} · {inr(o.total)}
                </div>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${statusColor(o.status)}`}>
                {LABEL[o.status]}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-[12px] border border-[#E4E8E5] p-8 text-center">
          <PackageSearch className="w-10 h-10 text-[#525B54]/40 mx-auto" />
          <p className="text-sm text-[#525B54] mt-2">No orders placed on this device yet.</p>
          <Link
            to="/search"
            className="inline-block mt-4 bg-[#1B4332] text-white text-xs font-semibold px-4 py-2 rounded-[8px]"
          >
            Browse Plants
          </Link>
        </div>
      )}
      <form onSubmit={lookup} className="bg-white rounded-[12px] border border-[#E4E8E5] p-4 space-y-3">
        <h2 className="font-bold text-sm text-[#181C18]">Track an order from another device</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="oid" className="block text-xs font-semibold text-[#181C18] mb-1">
              Order ID
            </label>
            <input
              id="oid"
              value={id}
              onChange={(e) => setId(e.target.value)}
              placeholder="GHN-1001"
              className="w-full border border-[#E4E8E5] rounded-[8px] px-3 py-2.5 text-base sm:text-sm"
            />
          </div>
          <div>
            <label htmlFor="ph" className="block text-xs font-semibold text-[#181C18] mb-1">
              Mobile number
            </label>
            <input
              id="ph"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              inputMode="numeric"
              placeholder="10-digit mobile number"
              className="w-full border border-[#E4E8E5] rounded-[8px] px-3 py-2.5 text-base sm:text-sm tabular-nums"
            />
          </div>
        </div>
        {err && (
          <p role="alert" className="text-xs text-[#B91C1C]">
            {err}
          </p>
        )}
        <button className="bg-[#1B4332] text-white font-semibold text-sm px-5 py-2.5 rounded-[8px]">
          Track Order
        </button>
      </form>
    </div>
  );
};

