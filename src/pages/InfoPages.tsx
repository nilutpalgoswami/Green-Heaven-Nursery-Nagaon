import React from 'react';
import {
  Droplets,
  Heart,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  Sprout,
  Sun,
  Truck,
} from 'lucide-react';
import { useNursery } from '../context/NurseryContext';
import { Link, Route } from '../lib/router';
import { Breadcrumbs, ProductCard } from '../components/shop/Bits';
import { STORE_CONFIG } from '../config/storeConfig';

export const WishlistPage: React.FC = () => {
  const { wishlistIds, products } = useNursery();
  const items = wishlistIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => !!p);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Saved Wishlist' }]} />
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#181C18]">
          Saved Wishlist ({items.length})
        </h1>
        <p className="text-sm text-[#525B54] mt-1">
          Plants and garden essentials saved on this browser for your future garden.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-[12px] border border-[#E4E8E5] p-12 text-center max-w-lg mx-auto">
          <Heart className="w-10 h-10 text-[#525B54]/40 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-[#181C18]">Your wishlist is empty</h2>
          <p className="text-sm text-[#525B54] mt-1 mb-5">
            Tap the heart icon on any plant card to save varieties you love.
          </p>
          <Link
            to="/search"
            className="inline-block px-6 py-2.5 rounded-[8px] bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#133124]"
          >
            Explore Plant Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
};

export const CareGuidesPage: React.FC = () => {
  const guides = [
    {
      icon: Sun,
      title: '1. Indoor & Low-Light Foliage Care (Monstera, Snake Plant, Areca Palm)',
      points: [
        'Placement: Keep near an east- or north-facing window with bright filtered light. Avoid harsh midday direct sun which can scorch indoor leaves.',
        'Watering Rule: Always check the top 2 inches of potting mix with your finger. Water only when dry; overwatering is the #1 cause of root stress.',
        'Leaf Cleaning: Gently wipe dust off broad leaves like Monstera once every two weeks with a damp cloth so the plant breathes efficiently.',
      ],
    },
    {
      icon: Sprout,
      title: '2. Fruit Saplings & Kaji Nemu (Assam Lemon) Transplanting Guide',
      points: [
        'Pit Preparation: Dig a 1.5 ft × 1.5 ft pit (or use a 14–16 inch container). Mix garden soil with 30% Green Heaven Vermicompost and let it settle.',
        'Sunlight: Fruit plants require 5–6 hours of direct sunlight daily for vigorous flowering and fruit set.',
        'Root-Ball Care: Remove the nursery polybag carefully without breaking the earth ball around the roots, plant upright, and water thoroughly.',
      ],
    },
    {
      icon: Droplets,
      title: '3. Flowering & Outdoor Shrubs (Hibiscus, Jasmine, Roses)',
      points: [
        'Seasonal Feeding: Apply 200g–300g of earthworm vermicompost around the base every 3–4 weeks during active blooming months.',
        'Pruning: Trim spent blooms and weak crossing branches after each flowering cycle to stimulate fresh buds.',
        'Drainage: Ensure outdoor pots have clear drainage holes during Assam monsoon showers.',
      ],
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Plant Care Guides' }]} />

      <div className="bg-white rounded-[12px] border border-[#E4E8E5] p-6 sm:p-8">
        <div className="text-xs font-semibold text-[#1B4332] mb-2">
          Green Heaven Nursery Horticultural Notes
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#181C18]">
          Practical Plant Care &amp; Transplanting Guides
        </h1>
        <p className="text-sm text-[#525B54] mt-2 max-w-2xl leading-relaxed">
          Simple, field-tested guidelines from our Kawaimari nursery team to help your indoor
          plants, flowering shrubs, and fruit saplings thrive in Indian home conditions.
        </p>
      </div>

      <div className="space-y-5">
        {guides.map(({ icon: Icon, title, points }) => (
          <section
            key={title}
            className="bg-white rounded-[12px] border border-[#E4E8E5] p-6 space-y-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[8px] bg-[#E8F1EC] text-[#1B4332] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-[#181C18]">{title}</h2>
            </div>
            <ul className="space-y-2 text-sm text-[#525B54] pl-2">
              {points.map((pt, i) => (
                <li key={i} className="leading-relaxed">
                  • {pt}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="bg-[#E8F1EC] rounded-[12px] border border-[#E4E8E5] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-sans font-bold text-base text-[#181C18]">
            Have a specific plant health question?
          </h3>
          <p className="text-xs text-[#525B54] mt-0.5">
            Send a photo of your plant to {STORE_CONFIG.merchantPhoneFormatted} on WhatsApp for free
            nursery guidance.
          </p>
        </div>
        <a
          href={STORE_CONFIG.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="px-5 py-2.5 rounded-[8px] bg-[#1B4332] text-white text-xs font-semibold hover:bg-[#133124] inline-flex items-center gap-2 shrink-0"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Chat on WhatsApp</span>
        </a>
      </div>
    </div>
  );
};

export const PoliciesPage: React.FC<{ route: Route }> = ({ route }) => {
  const tab = route.query.get('tab') || 'shipping';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <Breadcrumbs
        items={[{ label: 'Home', to: '/' }, { label: 'Shipping & Replacement Policies' }]}
      />

      <div className="bg-white rounded-[12px] border border-[#E4E8E5] p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#181C18]">
            Nursery Shipping, Packaging &amp; Replacement Policies
          </h1>
          <p className="text-sm text-[#525B54] mt-1">
            Transparent fulfillment and live-arrival assurance from {STORE_CONFIG.brandName}, Nagaon.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div
            className={`p-5 rounded-[12px] border ${
              tab === 'shipping'
                ? 'border-[#1B4332] bg-[#E8F1EC]/30'
                : 'border-[#E4E8E5] bg-[#FAF9F6]'
            } space-y-3`}
          >
            <div className="flex items-center gap-2.5 text-[#1B4332] font-bold text-base">
              <Truck className="w-5 h-5" />
              <span>Shipping &amp; Breathable Packaging</span>
            </div>
            <ul className="space-y-2 text-xs text-[#525B54] leading-relaxed">
              <li>
                • <strong>Local Nagaon Delivery (PIN 7820xx):</strong> Dispatched directly from our
                Kawaimari nursery within 1–2 days. Free on orders above ₹
                {STORE_CONFIG.SHIPPING_RULES.freeDeliveryThreshold} (flat ₹
                {STORE_CONFIG.SHIPPING_RULES.localDeliveryFee} below threshold).
              </li>
              <li>
                • <strong>Free Nursery Pickup:</strong> Collect your handpicked plants directly at{' '}
                {STORE_CONFIG.address} ({STORE_CONFIG.timings}).
              </li>
              <li>
                • <strong>Assam &amp; All-India Courier:</strong> Root-balls are hydrated with
                coco-peat and secured in ventilated corrugated plant boxes (flat ₹
                {STORE_CONFIG.SHIPPING_RULES.panIndiaCourierFee}).
              </li>
            </ul>
          </div>

          <div
            className={`p-5 rounded-[12px] border ${
              tab === 'replacement'
                ? 'border-[#1B4332] bg-[#E8F1EC]/30'
                : 'border-[#E4E8E5] bg-[#FAF9F6]'
            } space-y-3`}
          >
            <div className="flex items-center gap-2.5 text-[#1B4332] font-bold text-base">
              <ShieldCheck className="w-5 h-5" />
              <span>Damage &amp; Live-Arrival Replacement</span>
            </div>
            <ul className="space-y-2 text-xs text-[#525B54] leading-relaxed">
              <li>
                • <strong>Natural Specimen Note:</strong> Live plants are natural living items;
                minor leaf bends or seasonal height variations are normal.
              </li>
              <li>
                • <strong>Transit Damage Protection:</strong> If a sapling or pot arrives severely
                damaged in transit, share an unboxing photo on WhatsApp (
                {STORE_CONFIG.merchantPhoneFormatted}) within 24 hours of delivery.
              </li>
              <li>
                • <strong>Resolution:</strong> We provide a free replacement sapling on your next
                dispatch or issue a direct UPI refund to your VPA.
              </li>
            </ul>
          </div>
        </div>

        <div className="p-4 rounded-[8px] bg-[#F2F5F3] border border-[#E4E8E5] flex items-center gap-3 text-xs text-[#525B54]">
          <PackageCheck className="w-5 h-5 text-[#1B4332] shrink-0" />
          <span>
            Questions about an existing order? Visit{' '}
            <Link to="/orders" className="text-[#1B4332] font-semibold underline">
              Track Order
            </Link>{' '}
            or message us at {STORE_CONFIG.merchantPhoneFormatted}.
          </span>
        </div>
      </div>
    </div>
  );
};
