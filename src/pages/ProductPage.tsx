import React, { useEffect, useState } from 'react';
import {
  Check,
  Heart,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Truck,
  Zap,
} from 'lucide-react';
import { useNursery } from '../context/NurseryContext';
import { navigate } from '../lib/router';
import {
  BotanicalImage,
  Breadcrumbs,
  Price,
  ProductRail,
  RatingChip,
  StockNote,
} from '../components/shop/Bits';
import { checkPincode, discountPct, estimateDelivery, inr } from '../lib/format';
import { FREE_DELIVERY_ABOVE, MAX_QTY_PER_ITEM, STORE_CONFIG } from '../config/storeConfig';
import { PlantImage } from '../components/PlantImage';

export const ProductPage: React.FC<{ id: string }> = ({ id }) => {
  const {
    getProduct,
    products,
    addToCart,
    toggleWishlist,
    isWishlisted,
    recordProductView,
  } = useNursery();

  const p = getProduct(id);
  const [qty, setQty] = useState(1);
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const [pin, setPin] = useState('');
  const [pinResult, setPinResult] = useState<ReturnType<typeof checkPincode> | null>(null);

  useEffect(() => {
    setSelectedImgIdx(0);
    if (p) {
      recordProductView(p.id);
    }
  }, [p, recordProductView]);

  if (!p) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center">
        <h1 className="text-2xl font-bold text-[#181C18]">This plant isn’t available</h1>
        <p className="text-sm text-[#525B54] mt-2">
          It may have been removed from the active nursery catalog.
        </p>
        <button
          type="button"
          onClick={() => navigate('/search')}
          className="mt-5 bg-[#1B4332] text-white font-semibold text-sm px-6 py-2.5 rounded-[8px] hover:bg-[#133124]"
        >
          Browse All Plants
        </button>
      </div>
    );
  }

  const gallery = (p.images ?? []).filter((x) => Boolean(x && x.trim()));
  const activeImage = gallery[selectedImgIdx] || '';

  const cap = Math.min(p.stock, MAX_QTY_PER_ITEM);
  const q = Math.min(qty, Math.max(cap, 1));
  const off = discountPct(p.price, p.originalPrice);
  const wished = isWishlisted(p.id);

  const similar = products
    .filter((x) => x.category === p.category && x.id !== p.id)
    .concat(products.filter((x) => x.category !== p.category && x.id !== p.id))
    .slice(0, 4);

  const buyNow = () => {
    addToCart(p, q, false);
    navigate('/checkout');
  };

  const specs: [string, string][] = [
    ['Category', p.subCategory ? `${p.category} · ${p.subCategory}` : p.category],
    ...(p.isService
      ? []
      : ([
          ['Pack / Pot Size', p.packSize || p.potSize || 'Pack of 1 (Grow Bag / 4-5 inch Nursery Pot)'],
          ['Sunlight Requirement', p.sunlight],
          [
            'Watering Need',
            p.watering
              ? `${p.watering}${p.wateringGuide ? ` — ${p.wateringGuide}` : ''}`
              : p.wateringGuide || 'Water when topsoil feels dry to the touch',
          ],
          ['Care Difficulty', p.careLevel],
          ...(typeof p.petFriendly === 'boolean'
            ? ([['Pet Friendly', p.petFriendly ? 'Yes — Non-toxic & pet safe' : 'Keep away from pets (mildly toxic if chewed)']] as [string, string][])
            : []),
          ...(p.careTip ? ([['Indian Climate Care Tip', p.careTip]] as [string, string][]) : []),
        ] as [string, string][])),
    ['Grown & Dispatched By', STORE_CONFIG.brandName],
    ['Nursery Location', STORE_CONFIG.address],
  ];

  const waInquiry = encodeURIComponent(
    p.whatsappOrderText ||
      `Hello Green Heaven Nursery, I want to order "${p.name}" at ${inr(p.price)}.`
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 space-y-10">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: p.category, to: `/search?cat=${encodeURIComponent(p.category)}` },
          { label: p.name },
        ]}
      />

      {/* Contiguous Purchase Module */}
      <div className="bg-white rounded-[12px] border border-[#E4E8E5] p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Product Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-3">
          <div className="relative aspect-[4/3] rounded-[12px] overflow-hidden bg-[#F2F5F3] border border-[#E4E8E5]">
            {selectedImgIdx > 0 && activeImage ? (
              <BotanicalImage
                src={activeImage}
                alt={p.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <PlantImage
                plant={p}
                hoverZoom={false}
                wrapperClassName="relative w-full h-full overflow-hidden"
                className="w-full h-full object-cover"
              />
            )}
            {p.badge && (
              <span className="absolute top-3 left-3 text-xs font-semibold bg-white/95 text-[#181C18] px-3 py-1 rounded-full border border-[#E4E8E5]">
                {p.badge}
              </span>
            )}
            <button
              type="button"
              onClick={() => toggleWishlist(p.id)}
              aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
              className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 border border-[#E4E8E5] flex items-center justify-center text-[#181C18] hover:text-[#B91C1C]"
            >
              <Heart className={`w-5 h-5 ${wished ? 'fill-[#B91C1C] text-[#B91C1C]' : ''}`} />
            </button>
          </div>

          {gallery.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {gallery.map((imgSrc, idx) => (
                <button
                  type="button"
                  key={`${idx}-${imgSrc.slice(0, 20)}`}
                  onClick={() => setSelectedImgIdx(idx)}
                  className={`w-16 h-16 rounded-[8px] overflow-hidden border-2 shrink-0 transition-all ${
                    selectedImgIdx === idx
                      ? 'border-[#348E38] ring-2 ring-[#348E38]/20'
                      : 'border-[#E4E8E5] opacity-75 hover:opacity-100'
                  }`}
                >
                  <BotanicalImage
                    src={imgSrc}
                    alt={`${p.name} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Details */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <div className="flex items-center flex-wrap gap-2 text-xs text-[#525B54] mb-1.5">
              <span>{p.category}</span>
              {p.subCategory && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#1B4332]">{p.subCategory}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{p.careLevel}</span>
              {p.petFriendly && (
                <span className="text-[11px] font-semibold text-[#1E7E4E] bg-[#E8F1EC] px-2 py-0.5 rounded-full">
                  Pet Friendly
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#181C18] leading-snug">
              {p.name}
            </h1>
            <div className="mt-2 flex items-center gap-3">
              <RatingChip rating={p.rating} count={p.reviewsCount} />
              <span aria-hidden="true" className="text-[#E4E8E5]">
                |
              </span>
              <StockNote stock={p.stock} />
            </div>
          </div>

          <div className="pt-3 border-t border-[#E4E8E5]">
            <Price product={p} big />
            {off > 0 && (
              <p className="text-xs text-[#1E7E4E] font-medium mt-1 tabular-nums">
                You save {inr((p.originalPrice ?? p.price) - p.price)} · Inclusive of all taxes
              </p>
            )}
          </div>

          <p className="text-[15px] text-[#525B54] leading-relaxed">{p.description}</p>

          {/* Quantity & Actions */}
          {p.stock > 0 && (
            <div className="flex items-center gap-4 pt-1">
              <span className="text-sm font-semibold text-[#181C18]">Quantity</span>
              <div className="inline-flex items-center border border-[#E4E8E5] rounded-[8px] bg-[#FAF9F6]">
                <button
                  type="button"
                  onClick={() => setQty(Math.max(1, q - 1))}
                  disabled={q <= 1}
                  aria-label="Decrease quantity"
                  className="p-2.5 text-[#181C18] hover:bg-[#E8F1EC] rounded-l-[8px] disabled:opacity-40"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span
                  className="w-10 text-center text-sm font-semibold tabular-nums"
                  aria-live="polite"
                >
                  {q}
                </span>
                <button
                  type="button"
                  onClick={() => setQty(Math.min(cap, q + 1))}
                  disabled={q >= cap}
                  aria-label="Increase quantity"
                  className="p-2.5 text-[#181C18] hover:bg-[#E8F1EC] rounded-r-[8px] disabled:opacity-40"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <span className="text-xs text-[#525B54] tabular-nums">
                ({p.stock} available at nursery)
              </span>
            </div>
          )}

          <div className="hidden lg:grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => addToCart(p, q, true)}
              disabled={p.stock === 0}
              className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-[8px] bg-[#1B4332] text-white font-semibold text-sm hover:bg-[#133124] active:bg-[#0E241A] disabled:bg-[#F2F5F3] disabled:text-[#525B54]"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to Cart</span>
            </button>
            <button
              type="button"
              onClick={buyNow}
              disabled={p.stock === 0}
              className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-[8px] bg-[#348E38] text-white font-semibold text-sm hover:bg-[#2A742E] disabled:bg-[#F2F5F3] disabled:text-[#525B54]"
            >
              <Zap className="w-4 h-4" />
              <span>Buy Now (UPI Prepaid)</span>
            </button>
          </div>

          {/* All-India Delivery PIN Checker */}
          {!p.isService && (
            <div className="pt-5 border-t border-[#E4E8E5] space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-sans text-xs font-semibold text-[#181C18] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#1B4332]" />
                  <span>Check Delivery &amp; Packaging Serviceability (All India)</span>
                </h2>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setPinResult(checkPincode(pin));
                }}
                className="flex gap-2 max-w-sm"
              >
                <label htmlFor="pin-check" className="sr-only">
                  Enter 6-digit PIN code
                </label>
                <input
                  id="pin-check"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  placeholder="Enter 6-digit PIN (e.g. 782002)"
                  className="flex-1 border border-[#E4E8E5] rounded-[8px] px-3 py-2 text-sm tabular-nums bg-[#FAF9F6] focus:bg-white focus:border-[#1B4332] focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[8px] bg-[#F2F5F3] border border-[#E4E8E5] text-xs font-semibold text-[#1B4332] hover:bg-[#E8F1EC]"
                >
                  Check
                </button>
              </form>

              {pinResult && (
                <p
                  className={`text-xs flex items-start gap-1.5 ${
                    pinResult.ok ? 'text-[#1E7E4E]' : 'text-[#B91C1C]'
                  }`}
                >
                  {pinResult.ok && <Check className="w-4 h-4 shrink-0 mt-0.5" />}
                  <span>
                    {pinResult.ok ? `${pinResult.eta} · ${pinResult.label}` : pinResult.label}
                  </span>
                </p>
              )}

              <p className="text-xs text-[#525B54] flex items-center gap-1.5 tabular-nums">
                <Truck className="w-3.5 h-3.5 text-[#1B4332] shrink-0" />
                <span>
                  Free local delivery in Nagaon above {inr(FREE_DELIVERY_ABOVE)} · Free pickup at
                  Kawaimari nursery · Earliest dispatch: {estimateDelivery(1)}
                </span>
              </p>
            </div>
          )}

          {/* Direct Nursery WhatsApp Order / Help */}
          <div className="pt-3">
            <a
              href={`${STORE_CONFIG.whatsappUrl}?text=${waInquiry}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#1B4332] hover:underline"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Order or ask for live sapling photos on WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      {/* Botanical Specifications & Care Table */}
      <section className="bg-white rounded-[12px] border border-[#E4E8E5] p-5 sm:p-8">
        <h2 className="text-xl font-bold text-[#181C18] mb-4">
          Botanical Specifications &amp; Care Guide
        </h2>
        <dl className="divide-y divide-[#E4E8E5] text-sm max-w-2xl">
          {specs.map(([k, v]) => (
            <div key={k} className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 py-3">
              <dt className="text-[#525B54] font-medium">{k}</dt>
              <dd className="sm:col-span-2 text-[#181C18] font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Similar Plants Rail */}
      <ProductRail
        title="You Might Also Like"
        subtitle="Companion plants and garden essentials from our nursery"
        products={similar}
        seeAll="/search"
      />

      {/* Sticky Mobile Purchase Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E4E8E5] p-2.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => addToCart(p, q, true)}
          disabled={p.stock === 0}
          className="py-3 rounded-[8px] font-semibold text-xs border border-[#1B4332] text-[#1B4332] bg-white disabled:opacity-40"
        >
          Add to Cart
        </button>
        <button
          type="button"
          onClick={buyNow}
          disabled={p.stock === 0}
          className="py-3 rounded-[8px] font-semibold text-xs bg-[#1B4332] text-white disabled:opacity-40"
        >
          {p.stock === 0 ? 'Out of Stock' : 'Buy Now'}
        </button>
      </div>
    </div>
  );
};
