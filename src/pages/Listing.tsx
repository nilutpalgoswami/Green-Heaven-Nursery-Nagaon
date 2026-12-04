import React, { useMemo, useState } from 'react';
import { SlidersHorizontal, Sprout, X } from 'lucide-react';
import { useNursery } from '../context/NurseryContext';
import { navigate, Route } from '../lib/router';
import { Breadcrumbs, ProductCard } from '../components/shop/Bits';
import { ALL_CATEGORIES, CareLevel, SpaceTag } from '../types/nursery';
import { discountPct } from '../lib/format';

type Sort = 'relevance' | 'price-asc' | 'price-desc' | 'popular' | 'discount' | 'rating';

const PRICE_BANDS = [
  { label: 'Under ₹200', min: 0, max: 200 },
  { label: '₹200 – ₹400', min: 200, max: 400 },
  { label: '₹400 – ₹600', min: 400, max: 600 },
  { label: 'Over ₹600', min: 600, max: Infinity },
];

const CARE: CareLevel[] = ['Easy', 'Moderate', 'Low Maintenance'];

const SPACE_LABELS: Record<SpaceTag, string> = {
  'low-light': 'Low-Light Rooms',
  'office-desk': 'Office Desk',
  'pet-friendly': 'Pet-Friendly',
  'beginner-friendly': 'Beginner-Friendly',
  gifting: 'Living Gifts',
};

export const Listing: React.FC<{ route: Route }> = ({ route }) => {
  const { products } = useNursery();
  const q = route.query.get('q') ?? '';
  const cat = route.query.get('cat') ?? '';
  const tagParam = (route.query.get('tag') as SpaceTag | null) ?? '';
  const sort = (route.query.get('sort') as Sort) || 'relevance';
  const maxParam = Number(route.query.get('max')) || undefined;

  const [bands, setBands] = useState<number[]>([]);
  const [care, setCare] = useState<CareLevel[]>([]);
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [drawer, setDrawer] = useState(false);

  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(route.query);
    v ? p.set(k, v) : p.delete(k);
    navigate(`/search?${p.toString()}`);
  };

  const toggle = <T,>(arr: T[], v: T, set: (a: T[]) => void) =>
    set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = products.filter((p) => {
      if (cat && p.category !== cat) return false;
      if (tagParam && !(p.spaceTags ?? []).includes(tagParam as SpaceTag)) return false;
      if (s && !`${p.name} ${p.category} ${p.description}`.toLowerCase().includes(s)) return false;
      if (maxParam && p.price > maxParam) return false;
      if (
        bands.length &&
        !bands.some((i) => p.price >= PRICE_BANDS[i].min && p.price < PRICE_BANDS[i].max)
      )
        return false;
      if (care.length && !care.includes(p.careLevel)) return false;
      if (minRating && p.rating < minRating) return false;
      if (inStockOnly && p.stock === 0) return false;
      return true;
    });
    const rank = (p: (typeof list)[number]) => (p.stock === 0 ? 1 : 0);
    return list.sort((a, b) => {
      if (rank(a) !== rank(b)) return rank(a) - rank(b);
      switch (sort) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'popular':
          return b.reviewsCount - a.reviewsCount;
        case 'rating':
          return b.rating - a.rating;
        case 'discount':
          return discountPct(b.price, b.originalPrice) - discountPct(a.price, a.originalPrice);
        default:
          return (b.isSeasonal ? 1 : 0) - (a.isSeasonal ? 1 : 0);
      }
    });
  }, [products, q, cat, tagParam, sort, maxParam, bands, care, minRating, inStockOnly]);

  const activeCount =
    bands.length + care.length + (minRating ? 1 : 0) + (inStockOnly ? 1 : 0) + (tagParam ? 1 : 0);

  const clearAll = () => {
    setBands([]);
    setCare([]);
    setMinRating(0);
    setInStockOnly(false);
    if (tagParam) setParam('tag', '');
  };

  const pageHeading =
    cat ||
    (tagParam && SPACE_LABELS[tagParam as SpaceTag]) ||
    (q ? `Search results for “${q}”` : 'All Plants & Nursery Offerings');

  const Filters = (
    <div className="space-y-6 text-sm">
      <div>
        <h3 className="font-sans font-semibold text-xs text-[#525B54] mb-2">Category</h3>
        <ul className="space-y-1.5">
          <li>
            <button
              type="button"
              onClick={() => setParam('cat', '')}
              className={!cat ? 'font-bold text-[#1B4332]' : 'text-[#181C18] hover:text-[#1B4332]'}
            >
              All Categories
            </button>
          </li>
          {ALL_CATEGORIES.map((c) => (
            <li key={c}>
              <button
                type="button"
                onClick={() => setParam('cat', c)}
                className={
                  cat === c ? 'font-bold text-[#1B4332]' : 'text-[#181C18] hover:text-[#1B4332]'
                }
              >
                {c}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="font-sans font-semibold text-xs text-[#525B54] mb-2">Space &amp; Need</h3>
        <ul className="space-y-1.5">
          <li>
            <button
              type="button"
              onClick={() => setParam('tag', '')}
              className={
                !tagParam ? 'font-bold text-[#1B4332]' : 'text-[#181C18] hover:text-[#1B4332]'
              }
            >
              Any Space
            </button>
          </li>
          {(Object.keys(SPACE_LABELS) as SpaceTag[]).map((t) => (
            <li key={t}>
              <button
                type="button"
                onClick={() => setParam('tag', t)}
                className={
                  tagParam === t
                    ? 'font-bold text-[#1B4332]'
                    : 'text-[#181C18] hover:text-[#1B4332]'
                }
              >
                {SPACE_LABELS[t]}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="font-sans font-semibold text-xs text-[#525B54] mb-2">Price Range</h3>
        <div className="space-y-1.5 tabular-nums">
          {PRICE_BANDS.map((b, i) => (
            <label key={b.label} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={bands.includes(i)}
                onChange={() => toggle(bands, i, setBands)}
                className="accent-[#1B4332]"
              />
              <span>{b.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-sans font-semibold text-xs text-[#525B54] mb-2">Care Level</h3>
        <div className="space-y-1.5">
          {CARE.map((c) => (
            <label key={c} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={care.includes(c)}
                onChange={() => toggle(care, c, setCare)}
                className="accent-[#1B4332]"
              />
              <span>{c}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-sans font-semibold text-xs text-[#525B54] mb-2">Customer Rating</h3>
        <div className="space-y-1.5 tabular-nums">
          {[4.5, 4, 3].map((r) => (
            <label key={r} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="rating"
                checked={minRating === r}
                onChange={() => setMinRating(r)}
                className="accent-[#1B4332]"
              />
              <span>{r}★ &amp; above</span>
            </label>
          ))}
          {minRating > 0 && (
            <button
              type="button"
              onClick={() => setMinRating(0)}
              className="text-xs text-[#1B4332] underline mt-1"
            >
              Clear rating filter
            </button>
          )}
        </div>
      </div>

      <label className="flex items-center gap-2 cursor-pointer pt-2 border-t border-[#E4E8E5]">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => setInStockOnly(e.target.checked)}
          className="accent-[#1B4332]"
        />
        <span>In-stock items only</span>
      </label>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: pageHeading }]} />

      <div className="flex gap-6 items-start">
        <aside className="hidden lg:block w-64 shrink-0 bg-white rounded-[12px] border border-[#E4E8E5] p-5 sticky top-24">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#E4E8E5]">
            <h2 className="font-sans font-bold text-base text-[#181C18]">Filters</h2>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="text-xs text-[#1B4332] font-semibold hover:underline"
              >
                Reset
              </button>
            )}
          </div>
          {Filters}
        </aside>

        <section className="flex-1 min-w-0">
          <div className="bg-white rounded-[12px] border border-[#E4E8E5] p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#181C18]">{pageHeading}</h1>
              <p className="text-xs text-[#525B54] tabular-nums mt-0.5">
                Showing {results.length} {results.length === 1 ? 'plant / item' : 'plants & items'}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDrawer(true)}
                className="lg:hidden flex items-center gap-1.5 text-xs font-semibold border border-[#E4E8E5] rounded-[8px] px-3 py-2 bg-[#FAF9F6]"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Filters{activeCount > 0 && ` (${activeCount})`}</span>
              </button>

              <label className="text-xs flex items-center gap-2">
                <span className="text-[#525B54] hidden sm:inline">Sort by</span>
                <select
                  value={sort}
                  onChange={(e) =>
                    setParam('sort', e.target.value === 'relevance' ? '' : e.target.value)
                  }
                  className="border border-[#E4E8E5] rounded-[8px] px-3 py-2 text-xs font-medium bg-white text-[#181C18]"
                >
                  <option value="relevance">Featured</option>
                  <option value="popular">Bestselling</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="discount">Savings %</option>
                  <option value="rating">Customer Rating</option>
                </select>
              </label>
            </div>
          </div>

          {results.length === 0 ? (
            <div className="bg-white rounded-[12px] border border-[#E4E8E5] p-12 text-center">
              <Sprout className="w-10 h-10 text-[#525B54]/40 mx-auto mb-3" />
              <h2 className="text-lg font-bold text-[#181C18]">No matching plants found</h2>
              <p className="text-sm text-[#525B54] mt-1 mb-5">
                Try clearing one of your active filters or searching a broader plant category.
              </p>
              <button
                type="button"
                onClick={() => {
                  clearAll();
                  navigate('/search');
                }}
                className="bg-[#1B4332] text-white font-semibold text-xs px-5 py-2.5 rounded-[8px] hover:bg-[#133124]"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              {results.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>
      </div>

      {drawer && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filters"
        >
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 w-80 max-w-[88vw] bg-white p-5 overflow-y-auto animate-fadeIn flex flex-col">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E4E8E5]">
              <h2 className="font-sans font-bold text-base">Filters</h2>
              <button
                type="button"
                onClick={() => setDrawer(false)}
                aria-label="Close filters"
                className="p-1 text-[#525B54]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1">{Filters}</div>
            <div className="sticky bottom-0 bg-white pt-4 border-t border-[#E4E8E5] flex gap-2 mt-4">
              <button
                type="button"
                onClick={clearAll}
                className="flex-1 border border-[#E4E8E5] rounded-[8px] py-2.5 text-xs font-semibold"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setDrawer(false)}
                className="flex-1 bg-[#1B4332] text-white rounded-[8px] py-2.5 text-xs font-semibold tabular-nums"
              >
                Show {results.length} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
