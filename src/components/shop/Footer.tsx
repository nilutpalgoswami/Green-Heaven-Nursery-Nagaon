import React from 'react';
import { ArrowRight, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Link } from '../../lib/router';
import { STORE_CONFIG } from '../../config/storeConfig';
import { ALL_CATEGORIES } from '../../types/nursery';

const K_NEWSLETTER = 'ghn_newsletter_subscribers_v1';

export const Footer: React.FC = () => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState<string | null>(() => {
    try {
      return localStorage.getItem(K_NEWSLETTER);
    } catch {
      return null;
    }
  });
  const [err, setErr] = useState('');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setErr('Please enter a valid email address.');
      return;
    }
    try {
      localStorage.setItem(K_NEWSLETTER, clean);
    } catch {
      /* ignore */
    }
    setSubscribed(clean);
    setEmail('');
    setErr('');
  };

  return (
    <footer className="bg-[#0F4229] text-[#E8F5E9] mt-0 border-t border-[#1B4332]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 text-sm">
        {/* Column 1: Our Office (Gardener Template Style) */}
        <div className="space-y-4">
          <h4 className="font-serif text-xl font-bold text-white mb-4">Our Office</h4>
          <p className="text-xs text-[#E8F5E9]/80 leading-relaxed">
            Healthy live plants, fruit saplings, ornamental greenery, and earthworm-enriched
            vermicompost grown and hand-inspected at {STORE_CONFIG.brandName}, Nagaon, Assam.
          </p>
          <div className="space-y-2.5 text-xs text-[#E8F5E9]/90 pt-1">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#348E38] shrink-0 mt-0.5" />
              <a
                href={STORE_CONFIG.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white hover:underline"
              >
                {STORE_CONFIG.address}
              </a>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#348E38] shrink-0" />
              <a
                href={`tel:${STORE_CONFIG.merchantPhone}`}
                className="hover:text-white hover:underline tabular-nums"
              >
                {STORE_CONFIG.merchantPhoneFormatted}
              </a>
            </div>
            <div className="flex items-center gap-2.5">
              <MessageCircle className="w-4 h-4 text-[#348E38] shrink-0" />
              <a
                href={STORE_CONFIG.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white hover:underline"
              >
                WhatsApp Nursery Support
              </a>
            </div>
          </div>
        </div>

        {/* Column 2: Services & Plant Categories */}
        <div>
          <h4 className="font-serif text-xl font-bold text-white mb-4">Services &amp; Plants</h4>
          <ul className="space-y-2 text-xs text-[#E8F5E9]/85">
            <li>
              <Link to="/search" className="hover:text-white hover:underline flex items-center gap-1.5">
                <span className="text-[#348E38]">›</span> All Live Nursery Plants
              </Link>
            </li>
            {ALL_CATEGORIES.map((c) => (
              <li key={c}>
                <Link
                  to={`/search?cat=${encodeURIComponent(c)}`}
                  className="hover:text-white hover:underline flex items-center gap-1.5"
                >
                  <span className="text-[#348E38]">›</span> {c}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 3: Quick Links */}
        <div>
          <h4 className="font-serif text-xl font-bold text-white mb-4">Quick Links</h4>
          <ul className="space-y-2 text-xs text-[#E8F5E9]/85">
            <li>
              <Link to="/orders" className="hover:text-white hover:underline flex items-center gap-1.5">
                <span className="text-[#348E38]">›</span> Track Your Order
              </Link>
            </li>
            <li>
              <Link to="/care-guides" className="hover:text-white hover:underline flex items-center gap-1.5">
                <span className="text-[#348E38]">›</span> Plant Care Guides
              </Link>
            </li>
            <li>
              <Link to="/policies?tab=shipping" className="hover:text-white hover:underline flex items-center gap-1.5">
                <span className="text-[#348E38]">›</span> Delivery &amp; Packaging Policy
              </Link>
            </li>
            <li>
              <Link to="/policies?tab=replacement" className="hover:text-white hover:underline flex items-center gap-1.5">
                <span className="text-[#348E38]">›</span> Refund &amp; Replacement Policy
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-white hover:underline flex items-center gap-1.5">
                <span className="text-[#348E38]">›</span> Contact &amp; Google Maps
              </Link>
            </li>
            <li>
              <a
                href={STORE_CONFIG.meeshoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white hover:underline flex items-center gap-1.5"
              >
                <span className="text-[#348E38]">›</span> Official Meesho Shop
              </a>
            </li>
          </ul>
        </div>

        {/* Column 4: Personal plant support */}
      <div className="space-y-4">
        <h4 className="font-serif text-xl font-bold text-white mb-4">Need a little plant help?</h4>
        <p className="text-xs text-[#E8F5E9]/80 leading-relaxed">
          Ask our nursery team about plant availability, care, delivery, or choosing the right sapling for your space.
        </p>
        <a
          href={STORE_CONFIG.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#DCEBD8] px-5 py-3 text-xs font-bold text-[#123D27] transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <MessageCircle className="h-4 w-4" />
          Chat with the nursery
          <ArrowRight className="h-3.5 w-3.5" />
        </a>
        <div className="rounded-xl border border-white/15 bg-white/5 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C5D9C5]">Visit our nursery</p>
          <p className="mt-1 text-xs leading-relaxed text-[#E8F5E9]/85">
            Kawaimari, Haibargaon, Nagaon, Assam 782002
          </p>
          <Link to="/contact" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:underline">
            Get directions <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
      </div>

      <div className="bg-[#072A19] border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 text-xs text-[#E8F5E9]/75 flex flex-wrap items-center justify-between gap-3">
          <span>
            © {new Date().getFullYear()} <strong className="text-white">{STORE_CONFIG.brandName}</strong>, All Right Reserved.
          </span>
          <span>Kawaimari, Haibargaon, Nagaon, Assam 782002</span>
        </div>
      </div>
    </footer>
  );
};
