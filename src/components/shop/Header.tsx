import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Heart,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useNursery } from '../../context/NurseryContext';
import { Link, navigate } from '../../lib/router';
import { ALL_CATEGORIES } from '../../types/nursery';
import { STORE_CONFIG } from '../../config/storeConfig';
import { inr } from '../../lib/format';
import { PlantImage } from '../PlantImage';

export const Header: React.FC = () => {
  const {
    cartItemCount,
    wishlistIds,
    products,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    setCartDrawerOpen,
    customerUser,
    firebaseUser,
    setAuthModalOpen,
  } = useNursery();

  const isAdminAccount = firebaseUser?.email?.trim().toLowerCase() === 'abhiraj48411@gmail.com' && firebaseUser.emailVerified;
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileCategoriesExpanded, setMobileCategoriesExpanded] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  const matchingProducts = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(s) ||
          p.category.toLowerCase().includes(s) ||
          p.description.toLowerCase().includes(s)
      )
      .slice(0, 5);
  }, [q, products]);

  const matchingCategories = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return ALL_CATEGORIES.filter((c) => c.toLowerCase().includes(s));
  }, [q]);

  const executeSearch = (term: string) => {
    const clean = term.trim();
    if (clean) addRecentSearch(clean);
    setFocus(false);
    setActiveIndex(-1);
    navigate(clean ? `/search?q=${encodeURIComponent(clean)}` : '/search');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const totalItems = matchingProducts.length + matchingCategories.length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (totalItems > 0) setActiveIndex((prev) => (prev + 1) % totalItems);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (totalItems > 0) setActiveIndex((prev) => (prev - 1 + totalItems) % totalItems);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < matchingProducts.length) {
        const prod = matchingProducts[activeIndex];
        addRecentSearch(prod.name);
        setFocus(false);
        setActiveIndex(-1);
        navigate(`/product/${prod.id}`);
      } else if (
        activeIndex >= matchingProducts.length &&
        activeIndex < totalItems
      ) {
        const cat = matchingCategories[activeIndex - matchingProducts.length];
        setFocus(false);
        setActiveIndex(-1);
        navigate(`/search?cat=${encodeURIComponent(cat)}`);
      } else {
        executeSearch(q);
      }
    } else if (e.key === 'Escape') {
      setFocus(false);
      inputRef.current?.blur();
    }
  };

  return (
    <>
      {/* Gardener Template Topbar Start (Clean Phone + Address + Socials; No UPI / Breathable / Seller text) */}
      <div className="bg-[#0F4229] text-white text-xs hidden lg:block">
        <div className="max-w-7xl mx-auto px-6 h-10 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <a
              href={`tel:+91${STORE_CONFIG.merchantPhone}`}
              className="inline-flex items-center gap-2 text-white/90 hover:text-white transition-colors tabular-nums"
            >
              <Phone className="w-3.5 h-3.5 text-[#348E38]" />
              <span>{STORE_CONFIG.merchantPhoneFormatted}</span>
            </a>
            <a
              href={STORE_CONFIG.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-white/90 hover:text-white transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-[#348E38]" />
              <span>{STORE_CONFIG.address}</span>
            </a>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-white/80">Follow Us:</span>
            <a
              href="https://www.facebook.com/search/top?q=Green%20Heaven%20Nursery"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/90 hover:text-[#348E38] font-medium transition-colors"
            >
              Facebook
            </a>
            <a
              href={STORE_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/90 hover:text-[#348E38] font-medium transition-colors"
            >
              Instagram
            </a>
            <a
              href={STORE_CONFIG.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/90 hover:text-[#348E38] font-medium transition-colors"
            >
              WhatsApp
            </a>
            <a
              href={STORE_CONFIG.meeshoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/90 hover:text-[#348E38] font-medium transition-colors"
            >
              Meesho Shop
            </a>
          </div>
        </div>
      </div>
      {/* Topbar End */}

      {/* Gardener Template Sticky Navbar Start */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl shadow-[0_5px_24px_rgba(20,54,34,0.07)] border-b border-[#E7EBE3]">
        <div className="max-w-[1440px] mx-auto pl-4 sm:pl-6 lg:pl-10 pr-4 lg:pr-0 h-16 lg:h-20 flex items-center justify-between gap-4">
          {/* Left: Hamburger (mobile) + Gardener Brand Title */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-[6px] text-[#0F4229] hover:bg-[#E8F5E9]"
            >
              <Menu className="w-6 h-6" />
            </button>
            <Link
              to="/"
              className="font-serif text-xl sm:text-2xl lg:text-[28px] font-semibold tracking-[-0.04em] text-[#173D2B] whitespace-nowrap shrink-0"
            >
              Green Heaven Nursery
            </Link>
          </div>

          {/* Center: Gardener Template Navigation Links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 xl:gap-7 text-[15px] font-medium text-[#0F4229]"
          >
            <Link
              to="/"
              className="hover:text-[#348E38] transition-colors whitespace-nowrap"
            >
              Home
            </Link>
            <a
              href="#about-section"
              className="hover:text-[#348E38] transition-colors whitespace-nowrap"
            >
              About
            </a>
            <Link
              to="/search"
              className="hover:text-[#348E38] transition-colors whitespace-nowrap"
            >
              Shop Plants
            </Link>
            <a
              href="#services-section"
              className="hover:text-[#348E38] transition-colors whitespace-nowrap"
            >
              Services
            </a>
            <a
              href="#projects-section"
              className="hover:text-[#348E38] transition-colors whitespace-nowrap"
            >
              Projects
            </a>
            <Link
              to="/orders"
              className="hover:text-[#348E38] transition-colors whitespace-nowrap"
            >
              My Orders
            </Link>
            <a
              href="#contact"
              className="hover:text-[#348E38] transition-colors whitespace-nowrap"
            >
              Contact
            </a>
          </nav>

          {/* Right: Search, Account Sign-In, Cart & Signature Gardener Full-Height "Get A Quote" CTA */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 h-full">
            {/* Desktop Search */}
            <div className="hidden md:block relative w-48 xl:w-64">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  executeSearch(q);
                }}
                role="search"
              >
                <label htmlFor="desktop-search" className="sr-only">
                  Search plants and nursery care
                </label>
                <input
                  ref={inputRef}
                  id="desktop-search"
                  type="text"
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setActiveIndex(-1);
                  }}
                  onFocus={() => setFocus(true)}
                  onBlur={() => setTimeout(() => setFocus(false), 180)}
                  onKeyDown={handleKeyDown}
                  placeholder="Search plants, saplings..."
                  autoComplete="off"
                  className="w-full h-10 pl-9 pr-3 rounded-full bg-[#F5F6F0] border border-[#E5E9E1] focus:border-[#8BA184] focus:bg-white text-sm text-[#173D2B] placeholder:text-[#7A8478] focus:outline-none transition-colors"
                />
                <Search className="w-4 h-4 text-[#348E38] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </form>

              {/* Autocomplete Dropdown */}
              {focus && (
                <div className="absolute right-0 left-0 top-12 bg-white rounded-[8px] border border-[#E4E8E5] shadow-xl overflow-hidden z-50 text-sm">
                  {q.trim().length === 0 ? (
                    <div className="p-3">
                      <div className="flex items-center justify-between text-xs text-[#525368] mb-2">
                        <span className="font-semibold">Recent Searches</span>
                        {recentSearches.length > 0 && (
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              clearRecentSearches();
                            }}
                            className="text-xs text-[#348E38] hover:underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      {recentSearches.length === 0 ? (
                        <p className="text-xs text-[#525368] py-1">
                          Type a plant name like Monstera, Kaji Nemu, or Vermicompost
                        </p>
                      ) : (
                        <ul className="space-y-1">
                          {recentSearches.map((term) => (
                            <li key={term}>
                              <button
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setQ(term);
                                  executeSearch(term);
                                }}
                                className="w-full flex items-center gap-2 px-2 py-1.5 rounded-[6px] hover:bg-[#E8F5E9] text-left text-xs text-[#0F4229]"
                              >
                                <Clock className="w-3.5 h-3.5 text-[#348E38]" />
                                <span className="truncate">{term}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E4E8E5] max-h-96 overflow-y-auto">
                      {matchingCategories.length > 0 && (
                        <div className="p-2.5">
                          <div className="text-[11px] font-semibold text-[#525368] px-2 mb-1">
                            Categories
                          </div>
                          {matchingCategories.map((cat, idx) => {
                            const itemIdx = matchingProducts.length + idx;
                            return (
                              <button
                                key={cat}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setFocus(false);
                                  navigate(`/search?cat=${encodeURIComponent(cat)}`);
                                }}
                                className={`w-full text-left px-2.5 py-1.5 rounded-[6px] text-xs font-medium flex items-center justify-between ${
                                  activeIndex === itemIdx
                                    ? 'bg-[#E8F5E9] text-[#348E38]'
                                    : 'hover:bg-[#F4F9F4] text-[#0F4229]'
                                }`}
                              >
                                <span>{cat}</span>
                                <span className="text-[#525368]">Category →</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {matchingProducts.length > 0 ? (
                        <div className="p-2">
                          <div className="text-[11px] font-semibold text-[#525368] px-2 mb-1">
                            Matching Plants
                          </div>
                          {matchingProducts.map((p, idx) => (
                            <button
                              key={p.id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                addRecentSearch(q);
                                setFocus(false);
                                navigate(`/product/${p.id}`);
                              }}
                              className={`w-full flex items-center gap-3 p-2 rounded-[6px] text-left ${
                                activeIndex === idx ? 'bg-[#E8F5E9]' : 'hover:bg-[#F4F9F4]'
                              }`}
                            >
                              <PlantImage
                                plant={p}
                                compact
                                hoverZoom={false}
                                enableAdminSwap={false}
                                wrapperClassName="relative w-10 h-10 rounded-[6px] overflow-hidden shrink-0 border border-[#E4E8E5]"
                                className="w-full h-full object-cover"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-semibold text-[#0F4229] truncate">
                                  {p.name}
                                </div>
                                <div className="text-[11px] text-[#525368]">{p.category}</div>
                              </div>
                              <div className="text-xs font-bold text-[#348E38] tabular-nums shrink-0">
                                {inr(p.price)}
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 text-center text-xs text-[#525368]">
                          No plants matching &ldquo;{q}&rdquo;. Press Enter to search full catalog.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Wishlist Icon */}
            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlistIds.length} items)`}
              className="relative p-2 rounded-[6px] text-[#0F4229] hover:bg-[#E8F5E9] transition-colors"
            >
              <Heart className="w-5 h-5" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#348E38] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            {/* Sign In / Customer Account Button */}
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              aria-label={customerUser ? `Account: ${customerUser.name}` : 'Sign in to order'}
              className={`px-2.5 py-1.5 rounded-[6px] text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                customerUser
                  ? 'bg-[#E8F5E9] text-[#0F4229]'
                  : 'border border-[#348E38] text-[#348E38] hover:bg-[#E8F5E9]'
              }`}
            >
              <User className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline max-w-[90px] truncate">
                {customerUser ? customerUser.name.split(' ')[0] : 'Sign In'}
              </span>
            </button>

            {isAdminAccount && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[6px] bg-[#E8F5E9] text-[#0F4229] text-xs font-bold hover:bg-[#D7EED9] transition-colors whitespace-nowrap"
              >
                Admin Portal
              </Link>
            )}

            {/* Cart Button */}
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={`Shopping cart with ${cartItemCount} items`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[6px] bg-[#0F4229] text-white text-xs font-semibold hover:bg-[#348E38] transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              <span>({cartItemCount})</span>
            </button>

            {/* Gardener Template Full-Height Right CTA Button */}
            <a
              href="#quote-section"
              className="hidden xl:inline-flex items-center gap-2 h-full px-6 bg-[#348E38] hover:bg-[#2A742E] text-white font-semibold text-sm transition-colors whitespace-nowrap"
            >
              <span>Get A Quote</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Always-Visible Mobile Search Bar + Horizontal Quick Category Strip */}
        <div className="md:hidden px-3 pb-2.5 bg-white space-y-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeSearch(q);
            }}
            className="relative"
          >
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search plants, Kaji Nemu, vermicompost..."
              className="w-full h-10 pl-9 pr-16 rounded-full bg-[#F5F6F0] border border-[#E5E9E1] text-base sm:text-sm text-[#173D2B] placeholder:text-[#7A8478] focus:outline-none focus:border-[#8BA184] focus:bg-white"
            />
            <Search className="w-4 h-4 text-[#348E38] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            {q.trim().length > 0 && (
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-[4px] bg-[#348E38] text-white text-xs font-semibold"
              >
                Search
              </button>
            )}
          </form>

          {/* Horizontal Touch-Scrollable Category Bar for Mobile */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-0.5">
            <Link
              to="/search"
              className="text-xs font-semibold text-white bg-[#348E38] px-2.5 py-1 rounded-[4px] whitespace-nowrap shrink-0"
            >
              All Plants
            </Link>
            {ALL_CATEGORIES.map((cat) => (
              <Link
                key={cat}
                to={`/search?cat=${encodeURIComponent(cat)}`}
                className="text-xs font-medium text-[#0F4229] hover:text-[#348E38] bg-[#E8F5E9]/70 border border-[#E4E8E5] px-2.5 py-1 rounded-[4px] whitespace-nowrap shrink-0"
              >
                {cat}
              </Link>
            ))}
          </div>
        </div>
      </header>
      {/* Navbar End */}

      {/* Mobile Hamburger Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-80 max-w-[86vw] bg-white h-full shadow-2xl flex flex-col z-10 animate-fadeIn">
            <div className="p-4 bg-[#0F4229] text-white flex items-center justify-between">
              <span className="font-serif font-bold text-lg text-white">
                Green Heaven Nursery
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-1.5 rounded-[6px] text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-sm">
              {/* Sign In / Customer Profile Banner */}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAuthModalOpen(true);
                }}
                className="w-full p-3 rounded-[8px] bg-[#E8F5E9] text-[#0F4229] font-semibold flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#348E38]" />
                  <span>
                    {customerUser ? `Signed in: ${customerUser.name}` : 'Sign In to Place Orders'}
                  </span>
                </span>
                <span className="text-xs text-[#348E38]">{customerUser ? 'Edit' : 'Sign In →'}</span>
              </button>

              {isAdminAccount && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-2 p-3 rounded-[8px] bg-[#0F4229] text-white font-bold shadow-sm"
                >
                  Admin Portal
                </Link>
              )}

              {/* Categories Accordion */}
              <div>
                <button
                  type="button"
                  onClick={() => setMobileCategoriesExpanded((v) => !v)}
                  className="w-full flex items-center justify-between font-bold text-[#0F4229] py-2"
                >
                  <span>Plant Categories</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      mobileCategoriesExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {mobileCategoriesExpanded && (
                  <ul className="space-y-1 pl-2 border-l border-[#E4E8E5] mt-1">
                    <li>
                      <Link
                        to="/search"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block py-1.5 px-2 rounded-[6px] hover:bg-[#E8F5E9] font-semibold text-[#348E38]"
                      >
                        All Plants &amp; Products
                      </Link>
                    </li>
                    {ALL_CATEGORIES.map((cat) => (
                      <li key={cat}>
                        <Link
                          to={`/search?cat=${encodeURIComponent(cat)}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="block py-1.5 px-2 rounded-[6px] hover:bg-[#E8F5E9] text-[#525368]"
                        >
                          {cat}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border-t border-[#E4E8E5] pt-3 space-y-1">
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 px-2 rounded-[6px] hover:bg-[#E8F5E9] font-medium text-[#0F4229]"
                >
                  Home
                </Link>
                <Link
                  to="/orders"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 px-2 rounded-[6px] hover:bg-[#E8F5E9] font-medium text-[#0F4229]"
                >
                  Track / My Orders
                </Link>
                <Link
                  to="/wishlist"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 px-2 rounded-[6px] hover:bg-[#E8F5E9] font-medium text-[#0F4229]"
                >
                  Saved Wishlist ({wishlistIds.length})
                </Link>
                <Link
                  to="/care-guides"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2 px-2 rounded-[6px] hover:bg-[#E8F5E9] font-medium text-[#0F4229]"
                >
                  Plant Care Guides
                </Link>
              </div>
            </div>

            <div className="p-4 border-t border-[#E4E8E5] bg-[#F8FBF8] space-y-2 text-xs">
              <div className="font-semibold text-[#0F4229]">{STORE_CONFIG.brandName}</div>
              <div className="text-[#525368]">{STORE_CONFIG.address}</div>
              <a
                href={STORE_CONFIG.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-[6px] bg-[#348E38] text-white font-semibold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Support ({STORE_CONFIG.merchantPhoneFormatted})</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
