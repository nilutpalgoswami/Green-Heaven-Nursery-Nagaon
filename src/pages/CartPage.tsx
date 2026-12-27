import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useNursery } from '../context/NurseryContext';
import { Link, navigate } from '../lib/router';
import { StockNote } from '../components/shop/Bits';
import { PlantImage } from '../components/PlantImage';
import { inr, discountPct } from '../lib/format';
import { FREE_DELIVERY_ABOVE, MAX_QTY_PER_ITEM } from '../config';

export const PriceBox: React.FC = () => {
  const { cartTotal, cartMrpTotal, cartItemCount } = useNursery();
  const saved = cartMrpTotal - cartTotal;
  return (
    <div className="bg-white rounded-lg border border-stone-200">
      <h2 className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-stone-500 border-b border-stone-100">Price details</h2>
      <dl className="p-4 space-y-3 text-sm">
        <div className="flex justify-between"><dt>Price ({cartItemCount} {cartItemCount === 1 ? 'item' : 'items'})</dt><dd>{inr(cartMrpTotal)}</dd></div>
        {saved > 0 && <div className="flex justify-between"><dt>Discount</dt><dd className="text-emerald-700">− {inr(saved)}</dd></div>}
        <div className="flex justify-between text-stone-500"><dt>Delivery</dt><dd>Calculated at checkout</dd></div>
        <div className="flex justify-between font-bold text-base border-t border-dashed border-stone-300 pt-3"><dt>Subtotal</dt><dd>{inr(cartTotal)}</dd></div>
      </dl>
      {saved > 0 && <p className="px-4 pb-4 text-sm font-semibold text-emerald-700">You will save {inr(saved)} on this order</p>}
    </div>
  );
};

export const CartPage: React.FC = () => {
  const { cart, updateQuantity, removeFromCart, cartTotal, products } = useNursery();

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-lg border border-stone-200 p-10">
          <ShoppingBag className="w-14 h-14 text-stone-300 mx-auto mb-3" />
          <h1 className="font-bold text-lg">Your cart is empty</h1>
          <p className="text-sm text-stone-500 mt-1 mb-5">Add a few plants and they’ll show up here.</p>
          <Link to="/search" className="inline-block bg-brand text-white font-bold px-6 py-2.5 rounded">Shop now</Link>
        </div>
      </div>
    );
  }

  const toFree = FREE_DELIVERY_ABOVE - cartTotal;
  const pct = Math.min(100, (cartTotal / FREE_DELIVERY_ABOVE) * 100);
  void products;

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-4 grid lg:grid-cols-3 gap-4 items-start pb-28 lg:pb-4">
      <section className="lg:col-span-2 space-y-3">
        <div className="bg-white rounded-lg border border-stone-200 p-4">
          <p className="text-sm">
            {toFree > 0 ? <>Add <strong>{inr(toFree)}</strong> more for <strong>free local delivery</strong> in Nagaon</> : <strong className="text-emerald-700">You’ve unlocked free local delivery in Nagaon 🎉</strong>}
          </p>
          <div className="h-2 bg-stone-100 rounded-full mt-2 overflow-hidden"><div className="h-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} /></div>
        </div>

        <div className="bg-white rounded-lg border border-stone-200 divide-y divide-stone-100">
          <h1 className="px-4 py-3 font-bold">My Cart ({cart.length})</h1>
          {cart.map(({ product: p, quantity }) => {
            const cap = Math.min(p.stock, MAX_QTY_PER_ITEM);
            const off = discountPct(p.price, p.originalPrice);
            return (
              <div key={p.id} className="p-4 flex gap-4">
                <Link to={`/product/${p.id}`} className="shrink-0">
                  <PlantImage
                    plant={p}
                    compact
                    hoverZoom={false}
                    enableAdminSwap={false}
                    wrapperClassName="relative w-20 h-20 sm:w-24 sm:h-24 rounded overflow-hidden border border-stone-200"
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link to={`/product/${p.id}`} className="font-semibold text-sm hover:text-brand-light line-clamp-2">{p.name}</Link>
                  <div className="text-xs text-stone-500 mt-0.5">{p.category}</div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-bold">{inr(p.price * quantity)}</span>
                    {off > 0 && <><span className="text-xs text-stone-400 line-through">{inr(p.originalPrice! * quantity)}</span><span className="text-xs font-bold text-emerald-700">{off}% off</span></>}
                  </div>
                  <div className="mt-1"><StockNote stock={p.stock} /></div>
                  <div className="mt-3 flex items-center gap-4">
                    <div className="flex items-center border border-stone-300 rounded">
                      <button onClick={() => updateQuantity(p.id, quantity - 1)} aria-label={`Decrease ${p.name}`} className="p-1.5"><Minus className="w-4 h-4" /></button>
                      <span className="w-9 text-center text-sm font-bold">{quantity}</span>
                      <button onClick={() => updateQuantity(p.id, quantity + 1)} disabled={quantity >= cap} aria-label={`Increase ${p.name}`} className="p-1.5 disabled:text-stone-300"><Plus className="w-4 h-4" /></button>
                    </div>
                    <button onClick={() => removeFromCart(p.id)} className="text-xs font-bold uppercase text-stone-600 hover:text-rose-600 flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Remove</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <aside className="space-y-3 lg:sticky lg:top-36">
        <PriceBox />
        <button onClick={() => navigate('/checkout')} className="hidden lg:block w-full bg-buy text-white font-bold py-3.5 rounded">Place order</button>
      </aside>

      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-stone-200 p-3 flex items-center gap-3">
        <div className="flex-1"><div className="text-xs text-stone-500">Subtotal</div><div className="font-bold">{inr(cartTotal)}</div></div>
        <button onClick={() => navigate('/checkout')} className="bg-buy text-white font-bold px-8 py-3 rounded">Place order</button>
      </div>
    </div>
  );
};
