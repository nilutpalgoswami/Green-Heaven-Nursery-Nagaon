import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Eye,
  Flower2,
  ExternalLink as LinkIcon,
  Phone,
  Plus,
  Scissors,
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
import { ALL_CATEGORIES } from '../types/nursery';
import { STORE_CONFIG } from '../config/storeConfig';

const HERO_SLIDES = [
  {
    id: 1,
    badge: 'Kawaimari · Haibargaon · Nagaon, Assam',
    title: 'Make Your Home Like Garden',
    subtitle:
      'Premium Flower, Fruit, Ornamental, Indoor, Medicinal & Vegetable Plants raised with care at Green Heaven Nursery.',
    image:
      'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=1920&q=90',
    ctaPrimary: { label: 'Explore Plants', to: '/search' },
    ctaSecondary: { label: 'Get A Free Quote', href: '#quote-section' },
  },
  {
    id: 2,
    badge: '100% Assam-Acclimatized Live Plants & Organic Vermicompost',
    title: 'Create Your Own Small Garden At Home',
    subtitle:
      'From GI-Tagged Assam Kaji Nemu and Hybrid Mango Saplings to air-purifying indoor foliage and pure earthworm vermicompost.',
    image:
      'https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=1920&q=90',
    ctaPrimary: { label: 'Shop Catalog', to: '/search' },
    ctaSecondary: { label: 'Our Services', href: '#services-section' },
  },
];

const GARDENER_SERVICES = [
  {
    id: 'landscaping',
    title: 'Landscaping & Lawn Design',
    description:
      'Complete residential and commercial garden landscaping in Nagaon with ornamental plants, palms, and lush lawn turf.',
    image:
      'https://images.unsplash.com/photo-1558904541-efa843a96f01?auto=format&fit=crop&w=1200&q=85',
    icon: Trees,
    link: '/search?cat=Gardening%20Services',
  },
  {
    id: 'pruning',
    title: 'Pruning & Canopy Care',
    description:
      'Professional pruning, shaping, and seasonal maintenance for flowering shrubs, hedges, and fruit trees.',
    image:
      'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=1200&q=85',
    icon: Scissors,
    link: '/search?cat=Gardening%20Services',
  },
  {
    id: 'irrigation',
    title: 'Irrigation & Potting Soil Prep',
    description:
      'Proper drainage setup, repotting, and nutrient-rich soil preparation enriched with our pure organic vermicompost.',
    image:
      'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&w=1200&q=85',
    icon: Droplets,
    link: '/search?cat=Soil%20%26%20Fertilizers',
  },
  {
    id: 'maintenance',
    title: 'Garden Maintenance',
    description:
      'Routine home garden checkups, organic pest protection, and seasonal flower bed replenishment across Nagaon.',
    image:
      'https://images.unsplash.com/photo-1592150621744-aca64f48394a?auto=format&fit=crop&w=1200&q=85',
    icon: Shovel,
    link: '/search?cat=Gardening%20Services',
  },
  {
    id: 'vermicompost',
    title: 'Organic Vermicompost & Nutrition',
    description:
      '100% natural earthworm vermicompost produced at our nursery to boost root vigor, flowering, and fruit yield.',
    image:
      'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=1200&q=85',
    icon: Sprout,
    link: '/search?cat=Soil%20%26%20Fertilizers',
  },
  {
    id: 'urban',
    title: 'Urban & Balcony Gardening',
    description:
      'Curated indoor air-purifying plants, balcony flower arrangements, and compact kitchen vegetable saplings.',
    image:
      'https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=1200&q=85',
    icon: Flower2,
    link: '/search?cat=Indoor%20Plants',
  },
];

const GARDENER_PROJECTS = [
  {
    id: 'proj-1',
    title: 'Home Courtyard Landscaping',
    location: 'Haibargaon, Nagaon',
    category: 'complete',
    image:
      'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=1200&q=85',
    shopLink: '/search?cat=Outdoor%20Plants',
  },
  {
    id: 'proj-2',
    title: 'Pruning & Ornamental Hedge Styling',
    location: 'Kawaimari, Nagaon',
    category: 'ongoing',
    image:
      'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=1200&q=85',
    shopLink: '/search?cat=Decorative%20Plants',
  },
  {
    id: 'proj-3',
    title: 'Assam Kaji Nemu & Fruit Orchard',
    location: 'Nagaon District, Assam',
    category: 'complete',
    image:
      'https://images.unsplash.com/photo-1590502593747-42a996133562?auto=format&fit=crop&w=1200&q=85',
    shopLink: '/search?cat=Fruit%20Plants',
  },
  {
    id: 'proj-4',
    title: 'Terrace Flower & Rose Garden',
    location: 'Nagaon Town',
    category: 'ongoing',
    image:
      'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=1200&q=85',
    shopLink: '/search?cat=Outdoor%20Plants',
  },
  {
    id: 'proj-5',
    title: 'Organic Vermicompost Bed Preparation',
    location: 'Kawaimari Nursery',
    category: 'complete',
    image:
      'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&w=1200&q=85',
    shopLink: '/search?cat=Soil%20%26%20Fertilizers',
  },
  {
    id: 'proj-6',
    title: 'Indoor Tropical Foliage Styling',
    location: 'Haibargaon, Nagaon',
    category: 'ongoing',
    image:
      'https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=1200&q=85',
    shopLink: '/search?cat=Indoor%20Plants',
  },
];

const TEAM_MEMBERS = [
  {
    name: 'Lead Horticulture Specialist',
    role: 'Fruit Grafts & Medicinal Plants',
    image:
      'https://images.unsplash.com/photo-1591857177580-dc82b9ac4e1e?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Landscape & Garden Designer',
    role: 'Home Gardens & Ornamental Palms',
    image:
      'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Senior Nursery Care Expert',
    role: 'Organic Vermicompost & Indoor Foliage',
    image:
      'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=900&q=85',
  },
];

const TESTIMONIALS = [
  {
    name: 'Pranjal Bora',
    role: 'Home Gardener · Haibargaon, Nagaon',
    quote:
      'The Assam Kaji Nemu and grafted mango saplings I ordered from Green Heaven Nursery started thriving within weeks. Their organic vermicompost made a visible difference to all my balcony pots!',
    avatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
  },
  {
    name: 'Ankita Kalita',
    role: 'Interior & Plant Enthusiast · Nagaon',
    quote:
      'Best plant nursery in Nagaon! The Areca Palm, Monstera, and flowering hibiscuses arrived fresh and healthy. Ordering online with UPI and local delivery was super smooth.',
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
  },
];

export const Home: React.FC = () => {
  const { products, pushToast } = useNursery();
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [projectFilter, setProjectFilter] = useState<'all' | 'complete' | 'ongoing'>('all');
  const [lightboxImg, setLightboxImg] = useState<{ title: string; image: string } | null>(null);
  const [testimonialIdx, setTestimonialIdx] = useState(0);

  // Free Quote Form state
  const [quoteName, setQuoteName] = useState('');
  const [quoteEmail, setQuoteEmail] = useState('');
  const [quoteMobile, setQuoteMobile] = useState('');
  const [quoteService, setQuoteService] = useState('Home Garden & Live Plants');
  const [quoteMsg, setQuoteMsg] = useState('');

  const activeSlide = HERO_SLIDES[slideIdx];

  const filteredProducts =
    selectedCat === 'All'
      ? products.slice(0, 8)
      : products.filter((p) => p.category === selectedCat).slice(0, 8);

  const filteredProjects =
    projectFilter === 'all'
      ? GARDENER_PROJECTS
      : GARDENER_PROJECTS.filter((p) => p.category === projectFilter);

  const handleQuoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteName.trim() || quoteMobile.trim().length < 10) {
      pushToast({ message: 'Please enter your name and 10-digit mobile number for a quote.' });
      return;
    }
    const text = encodeURIComponent(
      `Hello Green Heaven Nursery, I would like a free quote.\nName: ${quoteName}\nMobile: ${quoteMobile}\nInterest: ${quoteService}\nMessage: ${quoteMsg || 'Please share plant availability & pricing.'}`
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
    <div className="bg-white">
      {/* 1. Gardener Template Carousel Start */}
      <section className="relative w-full h-[460px] sm:h-[560px] lg:h-[660px] overflow-hidden bg-[#0F4229]">
        <img
          src={activeSlide.image}
          alt={activeSlide.title}
          className="w-full h-full object-cover object-center transition-all duration-500"
        />
        <div className="absolute inset-0 bg-[#0F4229]/65 flex items-center justify-center px-4">
          <div className="max-w-3xl mx-auto text-center text-white space-y-5">
            <span className="inline-block px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-xs text-xs sm:text-sm font-semibold tracking-wide text-[#E8F5E9] border border-white/20">
              {activeSlide.badge}
            </span>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.12] tracking-tight">
              {activeSlide.title}
            </h1>
            <p className="text-sm sm:text-lg text-white/90 max-w-2xl mx-auto leading-relaxed">
              {activeSlide.subtitle}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to={activeSlide.ctaPrimary.to}
                className="px-7 py-3.5 rounded-[6px] bg-[#348E38] hover:bg-[#2A742E] text-white font-semibold text-sm sm:text-base transition-colors inline-flex items-center gap-2 shadow-lg"
              >
                <span>{activeSlide.ctaPrimary.label}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={activeSlide.ctaSecondary.href}
                className="px-7 py-3.5 rounded-[6px] bg-white hover:bg-[#E8F5E9] text-[#0F4229] font-semibold text-sm sm:text-base transition-colors"
              >
                {activeSlide.ctaSecondary.label}
              </a>
            </div>
          </div>
        </div>

        {/* Carousel Prev / Next Controls */}
        <button
          type="button"
          onClick={() => setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
          aria-label="Previous slide"
          className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#348E38]/80 hover:bg-[#348E38] text-white flex items-center justify-center transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
          aria-label="Next slide"
          className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#348E38]/80 hover:bg-[#348E38] text-white flex items-center justify-center transition-colors"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </section>
      {/* Carousel End */}

      {/* 2. Gardener Template Top Feature Start (3 Overlapping White Cards) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20 -mt-10 lg:-mt-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 bg-white rounded-[8px] shadow-[0_10px_40px_rgba(15,66,41,0.10)] border border-[#E4E8E5] divide-y lg:divide-y-0 lg:divide-x divide-[#E4E8E5]">
          <div className="p-6 sm:p-8 flex items-center gap-4 min-h-[140px]">
            <div className="w-14 h-14 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center shrink-0">
              <Check className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#0F4229]">No Hidden Cost</h3>
              <p className="text-xs sm:text-sm text-[#525368] mt-1">
                Direct nursery-gate prices on all live plants, fruit saplings &amp; organic vermicompost.
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-8 flex items-center gap-4 min-h-[140px]">
            <div className="w-14 h-14 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#0F4229]">Dedicated Team</h3>
              <p className="text-xs sm:text-sm text-[#525368] mt-1">
                Experienced local horticulturists in Kawaimari, Haibargaon, Nagaon ready to guide you.
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-8 flex items-center gap-4 min-h-[140px]">
            <div className="w-14 h-14 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center shrink-0">
              <Phone className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#0F4229]">Open 7 Days A Week</h3>
              <p className="text-xs sm:text-sm text-[#525368] mt-1 tabular-nums">
                8:00 AM – 6:30 PM daily · Call or WhatsApp {STORE_CONFIG.merchantPhoneFormatted}.
              </p>
            </div>
          </div>
        </div>
      </section>
      {/* Top Feature End */}

      {/* 3. Live Plant E-Commerce Storefront Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <p className="text-sm sm:text-base font-bold text-[#348E38] uppercase tracking-wider">
            Green Heaven Nursery Store
          </p>
          <h2 className="text-2xl sm:text-4xl font-bold text-[#0F4229] mt-1">
            Order Healthy Live Plants &amp; Vermicompost Online
          </h2>
          <p className="text-sm text-[#525368] mt-2">
            Sign in with your mobile number to place orders for local Nagaon delivery, nursery pickup, or All-India courier.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-6">
          {['All', ...ALL_CATEGORIES].map((cat) => {
            const active = selectedCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCat(cat)}
                className={`px-4 py-2 rounded-[6px] text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors shrink-0 ${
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

        {/* 2-Col Mobile / 4-Col Desktop Product Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="text-center mt-8">
          <Link
            to="/search"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[6px] bg-[#0F4229] hover:bg-[#348E38] text-white font-semibold text-sm transition-colors"
          >
            <span>View All {products.length} Nursery Plants &amp; Products</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 4. Gardener Template About Start (3-Column Signature Layout) */}
      <section id="about-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-[#E4E8E5]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end">
          {/* Col 1: Portrait Image */}
          <div className="lg:col-span-3">
            <BotanicalImage
              src="https://images.unsplash.com/photo-1591857177580-dc82b9ac4e1e?auto=format&fit=crop&w=1000&q=85"
              alt="Green Heaven Nursery Assam Horticulture"
              className="w-full h-80 sm:h-96 lg:h-[420px] object-cover rounded-[8px] shadow-md"
            />
          </div>

          {/* Col 2: Experience Number & Story */}
          <div className="lg:col-span-6 space-y-4">
            <div className="text-5xl sm:text-6xl font-bold text-[#348E38] leading-none tabular-nums">
              10+
            </div>
            <p className="text-sm font-bold text-[#348E38]">
              Years of Horticulture Excellence in Nagaon, Assam
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0F4229] leading-tight">
              We Make Your Home Like A Garden
            </h2>
            <p className="text-sm sm:text-base text-[#525368] leading-relaxed">
              Located at <strong>{STORE_CONFIG.address}</strong>, <strong>Green Heaven Nursery</strong> is a premier destination for healthy Flower Plants, Fruit Plants, Ornamental Plants, Indoor Plants, Medicinal Plants, Vegetable Plants, and 100% pure organic Vermicompost. Every sapling is nurtured to thrive in Assam&apos;s climate.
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

          {/* Col 3: Award Winning & Dedicated Team Blocks */}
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
              <h3 className="text-lg font-bold text-[#0F4229]">Dedicated Nursery Team</h3>
              <p className="text-xs sm:text-sm text-[#525368]">
                Complete after-purchase guidance on soil mix, watering schedules, and organic vermicompost care.
              </p>
            </div>
          </div>
        </div>
      </section>
      {/* About End */}

      {/* 5. Gardener Template Facts Start (Dark Green Parallax Counter Banner) */}
      <section
        className="relative py-16 my-8 bg-cover bg-center"
        style={{
          backgroundImage:
            'url(https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=1920&q=85)',
        }}
      >
        <div className="absolute inset-0 bg-[#0F4229]/80" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-3xl sm:text-5xl font-bold text-white tabular-nums">5,200+</div>
              <span className="text-sm sm:text-base font-semibold text-[#E8F5E9] mt-1 block">
                Happy Plant Parents
              </span>
            </div>
            <div>
              <div className="text-3xl sm:text-5xl font-bold text-white tabular-nums">480+</div>
              <span className="text-sm sm:text-base font-semibold text-[#E8F5E9] mt-1 block">
                Home Gardens Completed
              </span>
            </div>
            <div>
              <div className="text-3xl sm:text-5xl font-bold text-white tabular-nums">150+</div>
              <span className="text-sm sm:text-base font-semibold text-[#E8F5E9] mt-1 block">
                Live Plant Varieties
              </span>
            </div>
            <div>
              <div className="text-3xl sm:text-5xl font-bold text-white tabular-nums">100%</div>
              <span className="text-sm sm:text-base font-semibold text-[#E8F5E9] mt-1 block">
                Organic Vermicompost Quality
              </span>
            </div>
          </div>
        </div>
      </section>
      {/* Facts End */}

      {/* 6. Gardener Template Features Start ("Why Choosing Us!") */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-sm sm:text-base font-bold text-[#348E38]">Why Choosing Us!</p>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0F4229] leading-tight">
              Few Reasons Why People Choose Green Heaven Nursery!
            </h2>
            <p className="text-sm sm:text-base text-[#525368] leading-relaxed">
              Whether you are planting a backyard fruit orchard in Assam, decorating your living room with indoor foliage, or nourishing your flower beds with pure organic vermicompost, our nursery delivers healthy, pest-free plants at honest prices.
            </p>
            <div className="pt-2">
              <Link
                to="/search"
                className="inline-block px-7 py-3.5 rounded-[6px] bg-[#348E38] hover:bg-[#2A742E] text-white font-semibold text-sm transition-colors"
              >
                Explore More
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <div className="space-y-6">
                <div className="bg-white rounded-[8px] py-10 px-6 text-center shadow-[0_0_45px_rgba(0,0,0,0.08)] border border-[#E4E8E5]/60">
                  <div className="w-20 h-20 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center mx-auto mb-4">
                    <Check className="w-10 h-10 stroke-[2.5]" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F4229]">100% Satisfaction</h3>
                  <p className="text-xs text-[#525368] mt-1">
                    Hand-inspected live saplings and verified quality before dispatch
                  </p>
                </div>

                <div className="bg-white rounded-[8px] py-10 px-6 text-center shadow-[0_0_45px_rgba(0,0,0,0.08)] border border-[#E4E8E5]/60">
                  <div className="w-20 h-20 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center mx-auto mb-4">
                    <Users className="w-10 h-10" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F4229]">Dedicated Team</h3>
                  <p className="text-xs text-[#525368] mt-1">
                    Friendly plant care support on WhatsApp &amp; at our Kawaimari nursery
                  </p>
                </div>
              </div>

              <div>
                <div className="bg-white rounded-[8px] py-10 px-6 text-center shadow-[0_0_45px_rgba(0,0,0,0.08)] border border-[#E4E8E5]/60">
                  <div className="w-20 h-20 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center mx-auto mb-4">
                    <Wrench className="w-10 h-10" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F4229]">Modern Nursery Care</h3>
                  <p className="text-xs text-[#525368] mt-1">
                    Rich earthworm vermicompost, scientific grafting &amp; safe root packaging
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Features End */}

      {/* 7. Gardener Template Service Start (6 Hover-Image Service Cards) */}
      <section id="services-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="text-center max-w-lg mx-auto mb-10">
          <p className="text-sm sm:text-base font-bold text-[#348E38]">Our Services</p>
          <h2 className="text-2xl sm:text-4xl font-bold text-[#0F4229] mt-1">
            Services That We Offer For You
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {GARDENER_SERVICES.map((srv) => {
            const Icon = srv.icon;
            return (
              <div
                key={srv.id}
                className="group relative rounded-[8px] overflow-hidden bg-white shadow-[0_0_45px_rgba(0,0,0,0.07)] border border-[#E4E8E5] transition-all duration-300"
              >
                {/* Background image revealed on hover (Gardener signature effect) */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <img
                    src={srv.image}
                    alt={srv.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-[#0F4229]/75" />
                </div>

                <div className="relative z-10 p-7 sm:p-8 text-center flex flex-col items-center h-full">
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
                    <span>Read More</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      {/* Service End */}

      {/* 8. Gardener Template Quote Start ("Get A Free Quote" Parallax Form) */}
      <section
        id="quote-section"
        className="relative py-16 my-8 bg-cover bg-center"
        style={{
          backgroundImage:
            'url(https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=1920&q=85)',
        }}
      >
        <div className="absolute inset-0 bg-[#0F4229]/75" />
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6">
          <div className="bg-white rounded-[8px] p-6 sm:p-10 shadow-2xl">
            <div className="text-center mb-8">
              <p className="text-sm font-bold text-[#348E38]">Free Quote</p>
              <h2 className="text-2xl sm:text-4xl font-bold text-[#0F4229] mt-1">
                Get A Free Quote
              </h2>
              <p className="text-xs sm:text-sm text-[#525368] mt-1">
                Request bulk plant pricing, orchard saplings, vermicompost bags, or home landscaping in Nagaon.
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
                  className="px-8 py-3.5 rounded-[6px] bg-[#348E38] hover:bg-[#2A742E] text-white font-semibold text-sm transition-colors"
                >
                  Submit Now
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
      {/* Quote End */}

      {/* 9. Gardener Template Projects Start ("Some Of Our Wonderful Projects") */}
      <section id="projects-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="text-center max-w-lg mx-auto mb-8">
          <p className="text-sm sm:text-base font-bold text-[#348E38]">Our Projects</p>
          <h2 className="text-2xl sm:text-4xl font-bold text-[#0F4229] mt-1">
            Some Of Our Wonderful Projects
          </h2>
        </div>

        {/* Portfolio Filter Tabs */}
        <div className="flex justify-center mb-8">
          <div className="inline-flex rounded-[6px] bg-[#E8F5E9] p-1 gap-1">
            {[
              { id: 'all', label: 'All' },
              { id: 'complete', label: 'Complete Projects' },
              { id: 'ongoing', label: 'Ongoing Projects' },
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

        {/* 6-Card Portfolio Grid */}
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
              <div className="absolute inset-0 bg-[#0F4229]/70 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center p-6 text-center">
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
      {/* Projects End */}

      {/* 10. Gardener Template Team Start */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-[#E4E8E5]">
        <div className="text-center max-w-lg mx-auto mb-10">
          <p className="text-sm sm:text-base font-bold text-[#348E38]">Our Team</p>
          <h2 className="text-2xl sm:text-4xl font-bold text-[#0F4229] mt-1">
            Dedicated &amp; Experienced Team Members
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TEAM_MEMBERS.map((m) => (
            <div
              key={m.name}
              className="relative rounded-[8px] overflow-hidden shadow-md group aspect-[4/4.5]"
            >
              <img
                src={m.image}
                alt={m.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute bottom-4 left-4 right-12 bg-white rounded-[8px] p-4 shadow-lg">
                <h3 className="text-base font-bold text-[#0F4229]">{m.name}</h3>
                <p className="text-xs font-semibold text-[#348E38] mt-0.5">{m.role}</p>
                <div className="flex items-center gap-2 mt-2.5">
                  <a
                    href={STORE_CONFIG.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 rounded-full bg-[#E8F5E9] text-[#348E38] hover:bg-[#348E38] hover:text-white flex items-center justify-center text-xs font-bold transition-colors"
                  >
                    WA
                  </a>
                  <a
                    href={STORE_CONFIG.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-8 h-8 rounded-full bg-[#E8F5E9] text-[#348E38] hover:bg-[#348E38] hover:text-white flex items-center justify-center text-xs font-bold transition-colors"
                  >
                    IG
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      {/* Team End */}

      {/* 11. Gardener Template Testimonial Start */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-[#E4E8E5]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-sm sm:text-base font-bold text-[#348E38]">Testimonial</p>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0F4229] leading-tight">
              What Our Clients Say About Us!
            </h2>
            <p className="text-sm sm:text-base text-[#525368] leading-relaxed">
              Plant lovers across Haibargaon, Kawaimari, and Nagaon trust Green Heaven Nursery for healthy saplings, honest pricing, and expert gardening guidance.
            </p>
            <Link
              to="/search"
              className="inline-block px-6 py-3 rounded-[6px] bg-[#348E38] hover:bg-[#2A742E] text-white font-semibold text-sm transition-colors"
            >
              Shop Plants
            </Link>
          </div>

          <div className="lg:col-span-7">
            <div className="bg-[#F8FBF8] rounded-[8px] border border-[#E4E8E5] p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-4">
                <img
                  src={TESTIMONIALS[testimonialIdx].avatar}
                  alt={TESTIMONIALS[testimonialIdx].name}
                  className="w-16 h-16 rounded-[8px] object-cover border border-[#E4E8E5]"
                />
                <div>
                  <h3 className="text-lg font-bold text-[#0F4229]">
                    {TESTIMONIALS[testimonialIdx].name}
                  </h3>
                  <span className="text-xs text-[#348E38] font-semibold">
                    {TESTIMONIALS[testimonialIdx].role}
                  </span>
                </div>
              </div>
              <p className="text-base text-[#525368] italic leading-relaxed">
                &ldquo;{TESTIMONIALS[testimonialIdx].quote}&rdquo;
              </p>
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setTestimonialIdx((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)
                  }
                  aria-label="Previous testimonial"
                  className="w-9 h-9 rounded-[6px] bg-[#E8F5E9] text-[#348E38] hover:bg-[#348E38] hover:text-white flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setTestimonialIdx((prev) => (prev + 1) % TESTIMONIALS.length)}
                  aria-label="Next testimonial"
                  className="w-9 h-9 rounded-[6px] bg-[#E8F5E9] text-[#348E38] hover:bg-[#348E38] hover:text-white flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Testimonial End */}

      {/* Lightbox Modal for Project Preview */}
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
