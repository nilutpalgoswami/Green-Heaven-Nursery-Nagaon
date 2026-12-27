import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Eye,
  Flower2,
  MapPin,
  ExternalLink as LinkIcon,
  Phone,
  Plus,
  Scissors,
  Search,
  Shovel,
  Sprout,
  Trees,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useNursery } from '../context/NurseryContext';
import { Link } from '../lib/router';
import { BotanicalImage, ProductCard } from '../components/shop/Bits';
import { ALL_CATEGORIES, INDOOR_SUB_CATEGORIES, IndoorSubCategory } from '../types/nursery';
import { STORE_CONFIG } from '../config/storeConfig';

const PAGE_SIZE = 20;

const HERO_SLIDES = [
  {
    id: 1,
    badge: 'Kawaimari · Haibargaon · Nagaon, Assam (PIN 782002)',
    title: 'Healthy Live Plants & Organic Nursery Care in Nagaon',
    subtitle:
      'Shop Flower, Fruit, Ornamental, Indoor, Medicinal & Vegetable Plants alongside pure earthworm Vermicompost — raised and acclimatized at Green Heaven Nursery.',
    image: '/images/flower_plants.jpg',
    ctaPrimary: { label: 'Browse Plant Catalogue', to: '/search' },
    ctaSecondary: { label: 'Enquire / Bulk Quote', href: '#quote-section' },
  },
  {
    id: 2,
    badge: 'Assam-Acclimatized Saplings & Pure Earthworm Vermicompost',
    title: 'From GI-Tagged Assam Kaji Nemu to Lush Indoor Foliage',
    subtitle:
      'Direct nursery-gate pricing, local delivery across Nagaon, nursery pickup at Kawaimari, and UPI prepaid checkout.',
    image: '/images/fruit_plants.jpg',
    ctaPrimary: { label: 'Shop Fruit & Indoor Plants', to: '/search' },
    ctaSecondary: { label: 'Our Gardening Services', href: '#services-section' },
  },
];

const FEATURED_CATEGORY_CARDS = [
  {
    title: 'Indoor Plants',
    subtitle: 'Monstera, Snake Plant & Air-Purifying Foliage',
    image: '/images/indoor_plants.jpg',
    to: '/search?cat=Indoor%20Plants',
  },
  {
    title: 'Outdoor & Flower Plants',
    subtitle: 'Grafted Hibiscus, Rose, Jasmine & Seasonal Blooms',
    image: '/images/flower_plants.jpg',
    to: '/search?cat=Outdoor%20Plants',
  },
  {
    title: 'Fruit Plants',
    subtitle: 'GI-Tagged Assam Kaji Nemu & Grafted Orchard Saplings',
    image: '/images/kaji_nemu.jpg',
    to: '/search?cat=Fruit%20Plants',
  },
  {
    title: 'Palm Trees',
    subtitle: 'Lush Areca Palms & Architectural Landscape Palms',
    image: '/images/areca_palm.jpg',
    to: '/search?cat=Palm%20Trees',
  },
  {
    title: 'Decorative & Sacred Herbs',
    subtitle: 'Krishna Tulsi, Crotons & Variegated Shrubs',
    image: '/images/tulsi.jpg',
    to: '/search?cat=Decorative%20Plants',
  },
  {
    title: 'Soil & Vermicompost',
    subtitle: 'Earthworm Vermicompost & Potting Nutrition',
    image: '/images/vermicompost.jpg',
    to: '/search?cat=Soil%20%26%20Fertilizers',
  },
];

const GARDENER_SERVICES = [
  {
    id: 'landscaping',
    title: 'Landscaping & Lawn Design',
    description:
      'Complete residential and commercial garden landscaping in Nagaon with ornamental plants, palms, and lush lawn turf.',
    image: '/images/ornamental_plants.jpg',
    icon: Trees,
    link: '/search?cat=Gardening%20Services',
  },
  {
    id: 'pruning',
    title: 'Pruning & Canopy Care',
    description:
      'Professional pruning, shaping, and seasonal maintenance for flowering shrubs, hedges, and fruit trees.',
    image: '/images/hibiscus.jpg',
    icon: Scissors,
    link: '/search?cat=Gardening%20Services',
  },
  {
    id: 'irrigation',
    title: 'Potting Mix & Soil Preparation',
    description:
      'Proper drainage setup, repotting, and nutrient-rich soil preparation enriched with our pure organic vermicompost.',
    image: '/images/vermicompost.jpg',
    icon: Droplets,
    link: '/search?cat=Soil%20%26%20Fertilizers',
  },
  {
    id: 'maintenance',
    title: 'Home Garden Maintenance',
    description:
      'Routine home garden checkups, organic pest protection, and seasonal flower bed replenishment across Nagaon.',
    image: '/images/flower_plants.jpg',
    icon: Shovel,
    link: '/search?cat=Gardening%20Services',
  },
  {
    id: 'vermicompost',
    title: 'Organic Vermicompost Supply',
    description:
      'Natural earthworm vermicompost produced at our nursery to boost root vigor, flowering, and fruit yield.',
    image: '/images/vermicompost.jpg',
    icon: Sprout,
    link: '/search?cat=Soil%20%26%20Fertilizers',
  },
  {
    id: 'urban',
    title: 'Balcony & Indoor Plant Styling',
    description:
      'Curated indoor air-purifying plants, balcony flower arrangements, and compact kitchen vegetable saplings.',
    image: '/images/monstera.jpg',
    icon: Flower2,
    link: '/search?cat=Indoor%20Plants',
  },
];

const NURSERY_SHOWCASE = [
  {
    id: 'proj-1',
    title: 'Ornamental Foliage & Courtyard Plants',
    location: 'Kawaimari, Haibargaon, Nagaon',
    category: 'complete',
    image: '/images/ornamental_plants.jpg',
    shopLink: '/search?cat=Decorative%20Plants',
  },
  {
    id: 'proj-2',
    title: 'Assam Kaji Nemu & Fruit Sapling Beds',
    location: 'Green Heaven Nursery, Nagaon',
    category: 'complete',
    image: '/images/kaji_nemu.jpg',
    shopLink: '/search?cat=Fruit%20Plants',
  },
  {
    id: 'proj-3',
    title: 'Seasonal Flowering & Hibiscus Collection',
    location: 'Haibargaon, Nagaon',
    category: 'ongoing',
    image: '/images/hibiscus.jpg',
    shopLink: '/search?cat=Outdoor%20Plants',
  },
  {
    id: 'proj-4',
    title: 'Organic Earthworm Vermicompost Production',
    location: 'Kawaimari Nursery',
    category: 'complete',
    image: '/images/vermicompost.jpg',
    shopLink: '/search?cat=Soil%20%26%20Fertilizers',
  },
  {
    id: 'proj-5',
    title: 'Indoor Tropical Monstera & Snake Plants',
    location: 'Green Heaven Nursery, Nagaon',
    category: 'ongoing',
    image: '/images/monstera.jpg',
    shopLink: '/search?cat=Indoor%20Plants',
  },
  {
    id: 'proj-6',
    title: 'Kitchen Garden & Vegetable Saplings',
    location: 'Kawaimari, Nagaon',
    category: 'ongoing',
    image: '/images/vegetable_plants.jpg',
    shopLink: '/search?cat=Gardening%20Services',
  },
];

export const Home: React.FC = () => {
  const { products, pushToast } = useNursery();
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedCat, setSelectedCat] = useState<string>('Indoor Plants');
  const [selectedSubCat, setSelectedSubCat] = useState<'All' | IndoorSubCategory>('All');
  const [quickMaxPrice, setQuickMaxPrice] = useState<number | null>(null);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState<'all' | 'complete' | 'ongoing'>('all');
  const [lightboxImg, setLightboxImg] = useState<{ title: string; image: string } | null>(null);

  // Free Quote Form state
  const [quoteName, setQuoteName] = useState('');
  const [quoteEmail, setQuoteEmail] = useState('');
  const [quoteMobile, setQuoteMobile] = useState('');
  const [quoteService, setQuoteService] = useState('Home Garden & Live Plants');
  const [quoteMsg, setQuoteMsg] = useState('');

  const activeSlide = HERO_SLIDES[slideIdx];

  // Featured plants from the live Firestore catalogue
  const featuredPlants = useMemo(() => {
    const feat = products.filter((p) => p.isFeatured || p.isBestseller);
    return (feat.length > 0 ? feat : products).slice(0, 4);
  }, [products]);

  const handleSelectCat = (cat: string) => {
    setSelectedCat(cat);
    if (cat !== 'Indoor Plants') {
      setSelectedSubCat('All');
    }
    setVisibleCount(PAGE_SIZE);
  };

  const handleSelectSubCat = (sub: 'All' | IndoorSubCategory) => {
    setSelectedCat('Indoor Plants');
    setSelectedSubCat(sub);
    setVisibleCount(PAGE_SIZE);
  };

  const handleToggleQuickPrice = (maxPrice: number) => {
    setQuickMaxPrice((prev) => (prev === maxPrice ? null : maxPrice));
    setVisibleCount(PAGE_SIZE);
  };

  // Searchable & filterable live product catalogue
  const filteredProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return products.filter((p) => {
      const catMatch = selectedCat === 'All' || p.category === selectedCat;
      const subMatch =
        selectedCat !== 'Indoor Plants' ||
        selectedSubCat === 'All' ||
        p.subCategory === selectedSubCat;
      const priceMatch = quickMaxPrice === null || p.price <= quickMaxPrice;
      const searchMatch =
        !q ||
        `${p.name} ${p.category} ${p.subCategory ?? ''} ${p.badge ?? ''} ${p.sunlight} ${p.description}`
          .toLowerCase()
          .includes(q);
      return catMatch && subMatch && priceMatch && searchMatch;
    });
  }, [products, selectedCat, selectedSubCat, quickMaxPrice, catalogSearch]);

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );
  const remainingCount = Math.max(0, filteredProducts.length - visibleProducts.length);

  const filteredProjects =
    projectFilter === 'all'
      ? NURSERY_SHOWCASE
      : NURSERY_SHOWCASE.filter((p) => p.category === projectFilter);

  const handleQuoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteName.trim() || quoteMobile.trim().length < 10) {
      pushToast({ message: 'Please enter your name and 10-digit mobile number for a quote.' });
      return;
    }
    const text = encodeURIComponent(
      `Hello Green Heaven Nursery, I would like a quote.\nName: ${quoteName}\nMobile: ${quoteMobile}\nInterest: ${quoteService}\nMessage: ${quoteMsg || 'Please share plant availability & pricing.'}`
    );
    pushToast({ message: 'Quote request prepared! Connecting with our nursery team on WhatsApp.' });
    const link = document.createElement('a');
    link.href = `https://wa.me/91${STORE_CONFIG.merchantPhone}?text=${text}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setQuoteName('');
    setQuoteEmail('');
    setQuoteMobile('');
    setQuoteMsg('');
  };

  return (
    <div className="bg-white overflow-x-hidden">
      {/* 1. Premium split hero */}
      <section className="relative isolate overflow-hidden bg-[#F4F3EA]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_12%_18%,rgba(191,211,170,0.35),transparent_32%),radial-gradient(circle_at_90%_82%,rgba(222,197,151,0.25),transparent_30%)]" />
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-9 sm:py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5 relative z-10 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D8E2D1] bg-white/80 px-3.5 py-2 text-[11px] sm:text-xs font-semibold tracking-[0.12em] uppercase text-[#376347] shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#6D956B]" />
                Grown with care in Nagaon, Assam
              </div>
              <p className="mt-6 text-xs sm:text-sm font-semibold tracking-[0.2em] uppercase text-[#8B7652]">
                Green Heaven Nursery · Kawaimari
              </p>
              <h1 className="mt-3 font-serif text-[2.45rem] leading-[1.08] sm:text-5xl lg:text-[3.65rem] font-semibold tracking-[-0.045em] text-[#173D2B]">
                Bring home a little more <span className="italic text-[#64845D]">green.</span>
              </h1>
              <p className="mt-5 max-w-xl mx-auto lg:mx-0 text-sm sm:text-base leading-7 text-[#58665B]">
                Explore healthy flower, fruit, indoor, ornamental and vegetable plants, along with earthworm vermicompost — thoughtfully raised for gardens across Assam.
              </p>
              <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3">
                <Link
                  to="/search"
                  className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#214F36] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(33,79,54,0.18)] transition hover:-translate-y-0.5 hover:bg-[#173D2B]"
                >
                  Explore the collection <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#quote-section"
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#C8D2C3] bg-white/70 px-7 py-3.5 text-sm font-semibold text-[#214F36] transition hover:bg-white"
                >
                  Talk to our nursery
                </a>
              </div>
              <div className="mt-8 flex flex-wrap justify-center lg:justify-start gap-x-6 gap-y-3 text-xs font-medium text-[#5B6C5E]">
                <span className="inline-flex items-center gap-2"><Check className="w-4 h-4 text-[#64845D]" /> Hand-checked plants</span>
                <span className="inline-flex items-center gap-2"><MapPin className="w-4 h-4 text-[#64845D]" /> Nagaon, Assam</span>
              </div>
            </div>

            <div className="lg:col-span-7 relative">
              <div className="relative mx-auto max-w-2xl">
                <div className="absolute -inset-3 sm:-inset-5 rounded-[2rem] border border-[#D8DDCF] rotate-2" />
                <div className="relative overflow-hidden rounded-[1.5rem] sm:rounded-[2rem] bg-[#DDE6D7] shadow-[0_24px_70px_rgba(27,57,38,0.18)] aspect-[4/3]">
                  <img
                    src={activeSlide.image}
                    alt={activeSlide.title}
                    className="w-full h-full object-cover transition-all duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#102F20]/55 via-transparent to-transparent" />
                  <div className="absolute left-4 bottom-4 sm:left-7 sm:bottom-7 text-white">
                    <p className="text-[10px] sm:text-xs uppercase tracking-[0.18em] font-semibold text-white/80">From our nursery to your home</p>
                    <p className="mt-1 font-serif text-xl sm:text-2xl font-semibold">A greener everyday starts here.</p>
                  </div>
                </div>
                <div className="absolute -bottom-5 right-3 sm:right-8 rounded-2xl border border-[#E4E8DD] bg-white px-4 py-3 sm:px-5 sm:py-4 shadow-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#EDF2E8] flex items-center justify-center text-[#55764F]"><Sprout className="w-5 h-5" /></div>
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-[#214F36]">Rooted in local care</p>
                      <p className="text-[10px] sm:text-xs text-[#778176]">Kawaimari · Haibargaon</p>
                    </div>
                  </div>
                </div>
                <div className="absolute top-4 right-4 sm:top-6 sm:right-6 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
                    aria-label="Previous featured collection"
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 text-[#214F36] flex items-center justify-center shadow-md hover:bg-white"
                  ><ChevronLeft className="w-5 h-5" /></button>
                  <button
                    type="button"
                    onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
                    aria-label="Next featured collection"
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 text-[#214F36] flex items-center justify-center shadow-md hover:bg-white"
                  ><ChevronRight className="w-5 h-5" /></button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Top Feature Strip (3 Overlapping White Cards) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20 -mt-8 lg:-mt-14">
        <div className="grid grid-cols-1 lg:grid-cols-3 bg-white rounded-[8px] shadow-[0_10px_40px_rgba(15,66,41,0.10)] border border-[#E4E8E5] divide-y lg:divide-y-0 lg:divide-x divide-[#E4E8E5]">
          <div className="p-5 sm:p-7 flex items-center gap-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center shrink-0">
              <Check className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#0F4229]">
                Direct Nursery-Gate Prices
              </h3>
              <p className="text-xs sm:text-sm text-[#525368] mt-1">
                Transparent pricing on all live plants, fruit saplings &amp; organic vermicompost.
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-7 flex items-center gap-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#0F4229]">
                Kawaimari Horticulture Team
              </h3>
              <p className="text-xs sm:text-sm text-[#525368] mt-1">
                Local nursery guidance in Haibargaon, Nagaon for soil prep, grafting &amp; care.
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-7 flex items-center gap-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center shrink-0">
              <Phone className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#0F4229]">
                Open 7 Days A Week
              </h3>
              <p className="text-xs sm:text-sm text-[#525368] mt-1 tabular-nums">
                8:00 AM – 6:30 PM daily · Call or WhatsApp {STORE_CONFIG.merchantPhoneFormatted}.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Featured Categories Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <p className="text-xs sm:text-sm font-bold text-[#348E38] uppercase tracking-wider">
              Shop By Category
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F4229] mt-0.5">
              Explore Our Nursery Collections
            </h2>
          </div>
          <Link
            to="/search"
            className="text-xs sm:text-sm font-bold text-[#348E38] hover:text-[#0F4229] inline-flex items-center gap-1"
          >
            <span>Browse Full Catalogue</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
          {FEATURED_CATEGORY_CARDS.map((cat) => (
            <Link
              key={cat.title}
              to={cat.to}
              className="group bg-[#F8FBF8] rounded-[10px] border border-[#E4E8E5] overflow-hidden hover:border-[#348E38] transition-all flex flex-col"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#E8F5E9]">
                <BotanicalImage
                  src={cat.image}
                  alt={cat.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-3 flex-1 flex flex-col justify-between">
                <h3 className="font-bold text-xs sm:text-sm text-[#0F4229] group-hover:text-[#348E38] transition-colors">
                  {cat.title}
                </h3>
                <p className="text-[11px] text-[#525368] mt-1 line-clamp-2">{cat.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Featured / Popular Plants Section */}
      {featuredPlants.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#348E38] uppercase tracking-wider">
                Nursery Highlights
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F4229] mt-0.5">
                Featured &amp; Bestselling Plants
              </h2>
            </div>
            <Link
              to="/search?sort=popular"
              className="text-xs sm:text-sm font-bold text-[#348E38] hover:text-[#0F4229] inline-flex items-center gap-1"
            >
              <span>View All Featured</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
            {featuredPlants.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 5. Full Searchable Live Product Catalogue Section */}
      <section
        id="catalogue-section"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 border-t border-[#E4E8E5]"
      >
        <div className="text-center max-w-2xl mx-auto mb-6">
          <p className="text-xs sm:text-sm font-bold text-[#348E38] uppercase tracking-wider">
            Live Cloud Nursery Catalogue
          </p>
          <h2 className="text-2xl sm:text-4xl font-bold text-[#0F4229] mt-1">
            Order Live Plants &amp; Vermicompost Online
          </h2>
          <p className="text-xs sm:text-sm text-[#525368] mt-2">
            All published plants below are updated live from Green Heaven Nursery, Kawaimari, Nagaon. Sign in with your mobile number to order via UPI Prepaid.
          </p>
        </div>

        {/* Search + Category Filter Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0">
            {['All', ...ALL_CATEGORIES].map((cat) => {
              const active = selectedCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleSelectCat(cat)}
                  className={`px-3.5 py-2 rounded-[6px] text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors shrink-0 ${
                    active
                      ? 'bg-[#348E38] text-white shadow-xs'
                      : 'bg-[#E8F5E9] text-[#0F4229] hover:bg-[#348E38]/15'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#525368] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={catalogSearch}
              onChange={(e) => {
                setCatalogSearch(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Search plant name, light, or type..."
              className="w-full pl-9 pr-4 py-2 rounded-[6px] border border-[#E4E8E5] bg-[#F8FBF8] focus:bg-white focus:border-[#348E38] text-xs sm:text-sm text-[#0F4229] focus:outline-none"
            />
          </div>
        </div>

        {/* Budget Quick Price Filters + Indoor Sub-Category Pills */}
        <div className="space-y-3 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-[#F8FBF8] border border-[#E4E8E5] rounded-[10px] px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#525368] mr-1">Budget Filters:</span>
              <button
                type="button"
                onClick={() => handleToggleQuickPrice(99)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  quickMaxPrice === 99
                    ? 'bg-[#1B4332] text-white border-[#1B4332]'
                    : 'bg-white text-[#0F4229] border-[#CFE0D5] hover:border-[#348E38]'
                }`}
              >
                Under ₹99
              </button>
              <button
                type="button"
                onClick={() => handleToggleQuickPrice(149)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  quickMaxPrice === 149
                    ? 'bg-[#1B4332] text-white border-[#1B4332]'
                    : 'bg-white text-[#0F4229] border-[#CFE0D5] hover:border-[#348E38]'
                }`}
              >
                Under ₹149
              </button>
              {quickMaxPrice !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setQuickMaxPrice(null);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className="text-xs font-semibold text-[#348E38] hover:underline px-1.5"
                >
                  Clear price filter
                </button>
              )}
            </div>
            <p className="text-xs text-[#525368] tabular-nums">
              Showing <strong className="text-[#0F4229]">{visibleProducts.length}</strong> of{' '}
              <strong className="text-[#0F4229]">{filteredProducts.length}</strong> plants
            </p>
          </div>

          {selectedCat === 'Indoor Plants' && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {INDOOR_SUB_CATEGORIES.map((sub) => {
                const active = selectedSubCat === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => handleSelectSubCat(sub)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 ${
                      active
                        ? 'bg-[#0F4229] text-white border-[#0F4229]'
                        : 'bg-white text-[#0F4229] border-[#D8E5DC] hover:border-[#348E38] hover:bg-[#E8F5E9]/60'
                    }`}
                  >
                    {sub}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 2-Col Mobile / 4-Col Desktop Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-[#F8FBF8] rounded-[12px] border border-[#E4E8E5] p-10 text-center space-y-3">
            <Sprout className="w-10 h-10 text-[#348E38] mx-auto opacity-60" />
            <h3 className="text-base font-bold text-[#0F4229]">No matching plants found</h3>
            <p className="text-xs sm:text-sm text-[#525368]">
              Try clearing your search, price limit, or switching back to All categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCat('All');
                setSelectedSubCat('All');
                setQuickMaxPrice(null);
                setCatalogSearch('');
                setVisibleCount(PAGE_SIZE);
              }}
              className="px-5 py-2.5 rounded-[6px] bg-[#348E38] text-white text-xs font-semibold"
            >
              Show All Published Plants
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
              {visibleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {remainingCount > 0 && (
              <div className="text-center mt-7">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-[8px] bg-[#E8F5E9] hover:bg-[#348E38] text-[#0F4229] hover:text-white border border-[#CFE0D5] font-semibold text-sm transition-colors tabular-nums"
                >
                  <span>
                    Load More ({Math.min(PAGE_SIZE, remainingCount)} of {remainingCount} remaining)
                  </span>
                </button>
              </div>
            )}
          </>
        )}

        <div className="text-center mt-8">
          <Link
            to="/search"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[6px] bg-[#0F4229] hover:bg-[#348E38] text-white font-semibold text-sm transition-colors"
          >
            <span>Open Advanced Filter &amp; Sort View ({products.length} Items)</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 6. About Green Heaven Nursery (3-Column Layout with Local Photography) */}
      <section
        id="about-section"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-[#E4E8E5]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end">
          <div className="lg:col-span-3">
            <BotanicalImage
              src="/images/ornamental_plants.jpg"
              alt="Green Heaven Nursery Kawaimari Nagaon Assam"
              className="w-full h-72 sm:h-80 lg:h-[400px] object-cover rounded-[8px] shadow-md"
            />
          </div>

          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs sm:text-sm font-bold text-[#348E38] uppercase tracking-wider">
              Kawaimari · Haibargaon · Nagaon, Assam
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0F4229] leading-tight">
              Rooted in Assam&apos;s Horticulture Heritage
            </h2>
            <p className="text-sm sm:text-base text-[#525368] leading-relaxed">
              Located at <strong>{STORE_CONFIG.address}</strong>,{' '}
              <strong>Green Heaven Nursery</strong> supplies healthy Flower Plants, Fruit Plants,
              Ornamental Plants, Indoor Plants, Medicinal Plants, Vegetable Saplings, and pure
              earthworm Vermicompost. Every plant is acclimatized to Assam&apos;s soil and monsoon
              climate before reaching your home or orchard.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/search"
                className="inline-block px-6 py-3 rounded-[6px] bg-[#348E38] hover:bg-[#2A742E] text-white font-semibold text-sm transition-colors"
              >
                Explore Our Nursery
              </Link>
              <a
                href={STORE_CONFIG.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block px-6 py-3 rounded-[6px] bg-[#E8F5E9] hover:bg-[#348E38]/20 text-[#0F4229] font-semibold text-sm transition-colors"
              >
                Visit Us on Google Maps
              </a>
            </div>
          </div>

          <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6">
            <div className="border-l-2 border-[#E4E8E5] pl-5 space-y-2">
              <Award className="w-10 h-10 text-[#348E38]" />
              <h3 className="text-lg font-bold text-[#0F4229]">Assam Climate Hardened</h3>
              <p className="text-xs sm:text-sm text-[#525368]">
                Healthy root-stock and authentic grafted fruit varieties raised directly in Nagaon soil.
              </p>
            </div>
            <div className="border-l-2 border-[#E4E8E5] pl-5 space-y-2">
              <Users className="w-10 h-10 text-[#348E38]" />
              <h3 className="text-lg font-bold text-[#0F4229]">After-Purchase Care</h3>
              <p className="text-xs sm:text-sm text-[#525368]">
                Direct WhatsApp and in-nursery guidance on potting mix, watering schedules, and organic nutrition.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Verified Nursery Facts Strip (No Fake Stats) */}
      <section className="relative py-12 sm:py-14 my-6 bg-[#0F4229] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 text-center">
            <div>
              <div className="text-2xl sm:text-4xl font-bold text-white tabular-nums">7</div>
              <span className="text-xs sm:text-sm font-semibold text-[#E8F5E9] mt-1 block">
                Core Plant &amp; Garden Categories
              </span>
            </div>
            <div>
              <div className="text-2xl sm:text-4xl font-bold text-white tabular-nums">782002</div>
              <span className="text-xs sm:text-sm font-semibold text-[#E8F5E9] mt-1 block">
                Kawaimari, Haibargaon, Nagaon
              </span>
            </div>
            <div>
              <div className="text-2xl sm:text-4xl font-bold text-white tabular-nums">7 Days</div>
              <span className="text-xs sm:text-sm font-semibold text-[#E8F5E9] mt-1 block">
                Open 8:00 AM – 6:30 PM Daily
              </span>
            </div>
            <div>
              <div className="text-2xl sm:text-4xl font-bold text-white tabular-nums">100%</div>
              <span className="text-xs sm:text-sm font-semibold text-[#E8F5E9] mt-1 block">
                Earthworm Organic Vermicompost
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Why Choose Green Heaven Nursery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-sm sm:text-base font-bold text-[#348E38]">Why Choose Us</p>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0F4229] leading-tight">
              Why Gardeners Across Nagaon Trust Green Heaven Nursery
            </h2>
            <p className="text-sm sm:text-base text-[#525368] leading-relaxed">
              Whether you are planting a backyard fruit orchard in Assam, decorating your living room with indoor foliage, or nourishing your flower beds with pure organic vermicompost, our nursery delivers healthy, root-established plants at honest prices.
            </p>
            <div className="pt-2">
              <Link
                to="/search"
                className="inline-block px-7 py-3.5 rounded-[6px] bg-[#348E38] hover:bg-[#2A742E] text-white font-semibold text-sm transition-colors"
              >
                Browse Live Plants
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <div className="space-y-6">
                <div className="bg-white rounded-[8px] py-8 px-6 text-center shadow-[0_0_45px_rgba(0,0,0,0.06)] border border-[#E4E8E5]">
                  <div className="w-16 h-16 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center mx-auto mb-4">
                    <Check className="w-8 h-8 stroke-[2.5]" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F4229]">Hand-Inspected Saplings</h3>
                  <p className="text-xs text-[#525368] mt-1">
                    Verified root health and pest-free foliage before every local dispatch or pickup
                  </p>
                </div>

                <div className="bg-white rounded-[8px] py-8 px-6 text-center shadow-[0_0_45px_rgba(0,0,0,0.06)] border border-[#E4E8E5]">
                  <div className="w-16 h-16 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center mx-auto mb-4">
                    <Users className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F4229]">Local Nursery Support</h3>
                  <p className="text-xs text-[#525368] mt-1">
                    Friendly plant care support on WhatsApp &amp; at our Kawaimari nursery gate
                  </p>
                </div>
              </div>

              <div>
                <div className="bg-white rounded-[8px] py-8 px-6 text-center shadow-[0_0_45px_rgba(0,0,0,0.06)] border border-[#E4E8E5]">
                  <div className="w-16 h-16 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center mx-auto mb-4">
                    <Wrench className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F4229]">Scientific Nursery Care</h3>
                  <p className="text-xs text-[#525368] mt-1">
                    Rich earthworm vermicompost, authentic grafting &amp; breathable root-ball packaging
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Services Offered */}
      <section id="services-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-[#E4E8E5]">
        <div className="text-center max-w-lg mx-auto mb-10">
          <p className="text-sm sm:text-base font-bold text-[#348E38]">Our Services</p>
          <h2 className="text-2xl sm:text-4xl font-bold text-[#0F4229] mt-1">
            Nursery &amp; Gardening Services We Offer
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {GARDENER_SERVICES.map((srv) => {
            const Icon = srv.icon;
            return (
              <div
                key={srv.id}
                className="group relative rounded-[8px] overflow-hidden bg-white shadow-[0_0_35px_rgba(0,0,0,0.05)] border border-[#E4E8E5] transition-all duration-300"
              >
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <img
                    src={srv.image}
                    alt={srv.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-[#0F4229]/80" />
                </div>

                <div className="relative z-10 p-6 sm:p-8 text-center flex flex-col items-center h-full">
                  <div className="w-16 h-16 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center mb-4 shadow-xs">
                    <Icon className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-[#0F4229] group-hover:text-white transition-colors mb-3">
                    {srv.title}
                  </h3>
                  <p className="text-sm text-[#525368] group-hover:text-white/90 transition-colors mb-6 flex-1">
                    {srv.description}
                  </p>
                  <Link
                    to={srv.link}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-[6px] bg-[#E8F5E9] group-hover:bg-white text-[#0F4229] text-xs font-bold transition-colors"
                  >
                    <Plus className="w-4 h-4 text-[#348E38]" />
                    <span>Explore</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 10. Enquiry / Free Quote Section */}
      <section
        id="quote-section"
        className="relative py-14 sm:py-16 my-6 bg-[#0F4229]"
      >
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6">
          <div className="bg-white rounded-[8px] p-6 sm:p-10 shadow-2xl">
            <div className="text-center mb-8">
              <p className="text-sm font-bold text-[#348E38]">Direct Nursery Enquiry</p>
              <h2 className="text-2xl sm:text-4xl font-bold text-[#0F4229] mt-1">
                Request Bulk Plant Pricing or Landscaping Quote
              </h2>
              <p className="text-xs sm:text-sm text-[#525368] mt-1">
                Enquire about bulk fruit saplings, vermicompost bags, or home garden setup in Nagaon.
              </p>
            </div>

            <form onSubmit={handleQuoteSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="q-name" className="block text-xs font-semibold text-[#0F4229] mb-1">
                  Your Name *
                </label>
                <input
                  id="q-name"
                  type="text"
                  value={quoteName}
                  onChange={(e) => setQuoteName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-4 py-3 rounded-[6px] bg-[#E8F5E9]/60 border border-transparent focus:border-[#348E38] focus:bg-white text-base sm:text-sm text-[#0F4229] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="q-email" className="block text-xs font-semibold text-[#0F4229] mb-1">
                  Your Email (optional)
                </label>
                <input
                  id="q-email"
                  type="email"
                  value={quoteEmail}
                  onChange={(e) => setQuoteEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 rounded-[6px] bg-[#E8F5E9]/60 border border-transparent focus:border-[#348E38] focus:bg-white text-base sm:text-sm text-[#0F4229] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="q-mobile" className="block text-xs font-semibold text-[#0F4229] mb-1">
                  Your Mobile *
                </label>
                <input
                  id="q-mobile"
                  type="tel"
                  inputMode="numeric"
                  value={quoteMobile}
                  onChange={(e) => setQuoteMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit WhatsApp / Mobile number"
                  className="w-full px-4 py-3 rounded-[6px] bg-[#E8F5E9]/60 border border-transparent focus:border-[#348E38] focus:bg-white text-base sm:text-sm text-[#0F4229] focus:outline-none tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="q-service" className="block text-xs font-semibold text-[#0F4229] mb-1">
                  Service / Plant Type
                </label>
                <select
                  id="q-service"
                  value={quoteService}
                  onChange={(e) => setQuoteService(e.target.value)}
                  className="w-full px-4 py-3 rounded-[6px] bg-[#E8F5E9]/60 border border-transparent focus:border-[#348E38] focus:bg-white text-base sm:text-sm text-[#0F4229] focus:outline-none"
                >
                  <option>Home Garden &amp; Live Plants</option>
                  <option>Fruit &amp; Flower Saplings Bulk Order</option>
                  <option>Organic Vermicompost Supply</option>
                  <option>Landscaping &amp; Garden Maintenance</option>
                  <option>Indoor &amp; Office Plant Styling</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="q-msg" className="block text-xs font-semibold text-[#0F4229] mb-1">
                  Message
                </label>
                <textarea
                  id="q-msg"
                  rows={3}
                  value={quoteMsg}
                  onChange={(e) => setQuoteMsg(e.target.value)}
                  placeholder="Tell us which plants or garden service you need..."
                  className="w-full px-4 py-3 rounded-[6px] bg-[#E8F5E9]/60 border border-transparent focus:border-[#348E38] focus:bg-white text-base sm:text-sm text-[#0F4229] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 text-center pt-2">
                <button
                  type="submit"
                  className="w-full sm:w-auto px-8 py-3.5 rounded-[6px] bg-[#348E38] hover:bg-[#2A742E] text-white font-semibold text-sm transition-colors"
                >
                  Send Enquiry on WhatsApp
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* 11. Nursery Plant & Garden Gallery */}
      <section id="projects-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="text-center max-w-lg mx-auto mb-8">
          <p className="text-sm sm:text-base font-bold text-[#348E38]">Nursery Gallery</p>
          <h2 className="text-2xl sm:text-4xl font-bold text-[#0F4229] mt-1">
            Plants &amp; Growing Beds at Kawaimari
          </h2>
        </div>

        <div className="flex justify-center mb-8">
          <div className="inline-flex flex-wrap justify-center rounded-[6px] bg-[#E8F5E9] p-1 gap-1">
            {[
              { id: 'all', label: 'All Highlights' },
              { id: 'complete', label: 'Ready Saplings' },
              { id: 'ongoing', label: 'Seasonal Beds' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setProjectFilter(tab.id as 'all' | 'complete' | 'ongoing')}
                className={`px-4 py-2 rounded-[4px] text-xs sm:text-sm font-semibold transition-colors ${
                  projectFilter === tab.id
                    ? 'bg-[#348E38] text-white'
                    : 'text-[#0F4229] hover:text-[#348E38]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((proj) => (
            <div
              key={proj.id}
              className="group relative rounded-[8px] overflow-hidden shadow-md aspect-[4/3] bg-[#0F4229]"
            >
              <img
                src={proj.image}
                alt={proj.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-[#0F4229]/75 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center p-6 text-center">
                <h3 className="text-lg font-bold text-white mb-1">{proj.title}</h3>
                <p className="text-xs text-[#E8F5E9] mb-4">{proj.location}</p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setLightboxImg({ title: proj.title, image: proj.image })}
                    aria-label={`Preview ${proj.title}`}
                    className="w-10 h-10 rounded-full bg-[#E8F5E9] text-[#0F4229] hover:bg-[#348E38] hover:text-white flex items-center justify-center transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <Link
                    to={proj.shopLink}
                    aria-label={`Shop plants for ${proj.title}`}
                    className="w-10 h-10 rounded-full bg-[#E8F5E9] text-[#0F4229] hover:bg-[#348E38] hover:text-white flex items-center justify-center transition-colors"
                  >
                    <LinkIcon className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Lightbox Modal for Gallery Preview */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setLightboxImg(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-[8px] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 flex items-center justify-between border-b border-[#E4E8E5]">
              <h3 className="font-bold text-base text-[#0F4229]">{lightboxImg.title}</h3>
              <button
                type="button"
                onClick={() => setLightboxImg(null)}
                className="p-1.5 rounded-[6px] text-[#525368] hover:text-[#0F4229]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={lightboxImg.image}
              alt={lightboxImg.title}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
};
