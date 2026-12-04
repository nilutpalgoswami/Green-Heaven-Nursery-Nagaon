import React from 'react';
import { Order } from '../../types/nursery';
import { Printer, X, CheckCircle2, MapPin, Phone, QrCode } from 'lucide-react';

export const ShippingLabelModal: React.FC<{
  order: Order;
  onClose: () => void;
}> = ({ order, onClose }) => {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-stone-300 relative max-h-[95vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-stone-200">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-stone-700" />
            <h3 className="font-bold text-base text-stone-900">
              Packaging Label &amp; Delivery Slip
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Label Box */}
        <div className="border-2 border-stone-900 rounded-xl p-6 bg-white text-stone-900 text-xs space-y-5 print:border-black">
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-stone-900 pb-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                Shipper / Nursery:
              </span>
              <h2 className="font-serif font-bold text-xl text-[#0F291E]">
                Green Heaven Nursery
              </h2>
              <p className="text-xs text-stone-700 mt-0.5">
                Kawaimari, Haibargaon, Nagaon-782002, Assam
              </p>
              <p className="text-xs text-stone-700 font-mono">
                Phone: +91 99542 77057
              </p>
            </div>

            <div className="text-right">
              <div className="bg-stone-900 text-white px-3 py-1 font-mono font-bold text-sm tracking-wider">
                {order.id}
              </div>
              <div className="text-[11px] text-stone-600 mt-1">
                Date: {new Date(order.date).toLocaleDateString('en-IN')}
              </div>
              <div className="text-[10px] font-bold text-emerald-700 mt-0.5 uppercase">
                {order.deliveryType}
              </div>
            </div>
          </div>

          {/* Consignee / Delivery Address */}
          <div className="bg-stone-50 p-4 rounded-xl border border-stone-300">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block mb-1">
              Deliver To (Consignee):
            </span>
            <div className="font-bold text-sm text-stone-900">
              {order.customerName}
            </div>
            <div className="text-xs text-stone-800 mt-0.5 leading-relaxed font-medium">
              {order.customerAddress}
            </div>
            <div className="text-xs text-stone-700 font-mono mt-1">
              Contact: {order.customerPhone}
            </div>
          </div>

          {/* Items Table */}
          <div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-300 text-[11px] font-bold text-stone-600">
                  <th className="py-2">Item Description</th>
                  <th className="py-2 text-center">Qty</th>
                  <th className="py-2 text-right">Unit Price</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {order.items.map((item, idx) => (
                  <tr key={idx} className="text-xs">
                    <td className="py-2 font-medium">{item.name}</td>
                    <td className="py-2 text-center">{item.quantity}</td>
                    <td className="py-2 text-right font-mono">₹{item.price}</td>
                    <td className="py-2 text-right font-mono font-bold">
                      ₹{item.price * item.quantity}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-stone-900 text-xs font-bold">
                  <td colSpan={3} className="py-2 text-right">Subtotal:</td>
                  <td className="py-2 text-right font-mono">₹{order.subtotal}</td>
                </tr>
                <tr className="text-xs">
                  <td colSpan={3} className="py-1 text-right text-stone-600">Delivery Fee:</td>
                  <td className="py-1 text-right font-mono text-stone-600">
                    {order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee}`}
                  </td>
                </tr>
                <tr className="border-t border-stone-300 text-sm font-serif font-bold text-[#1B4332]">
                  <td colSpan={3} className="py-2 text-right">Total ({order.paymentMethod}):</td>
                  <td className="py-2 text-right font-mono">₹{order.total}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Barcode representation */}
          <div className="pt-3 border-t border-stone-300 flex items-center justify-between text-[11px]">
            <div>
              <div className="font-mono text-stone-700 tracking-widest text-xs">
                ||| | ||||| || |||||| | ||| || |||||||
              </div>
              <span className="text-[10px] text-stone-500 font-mono">
                AWB / Routing: {order.trackingNumber || `GHN-${order.id}-NGN`}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-xs bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Verified Nursery Dispatch</span>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-stone-300 rounded-xl text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            className="px-5 py-2 bg-stone-900 hover:bg-black text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Print Label &amp; Invoice</span>
          </button>
        </div>
      </div>
    </div>
  );
};
