import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Globe,
  Heart,
  Menu,
  MessageCircle,
  Phone,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import { MODEL_FINDER_MAP } from '../data/seed';
import { useStore } from '../context/StoreContext';
import { TRANSLATIONS } from '../lib/i18n';
import { formatPKR } from '../lib/format';
import { BrandLogo, CategoryIcon, ProfileAvatar, ResilientImage } from './Media';
import type { CategoryGroup } from '../types';

const MEGA_GROUPS: { key: CategoryGroup; labelKey: 'navPhones' | 'navAccessories' | 'navParts' | 'navGadgets' }[] = [
  { key: 'phones', labelKey: 'navPhones' },
  { key: 'accessories', labelKey: 'navAccessories' },
  { key: 'parts', labelKey: 'navParts' },
  { key: 'gadgets', labelKey: 'navGadgets' },
];

export function Header() {
  const {
    state,
    route,
    currentUser,
    isAdmin,
    cartCount,
    wishlistCount,
    navigate,
    setLanguage,
    addSearchHistory,
    clearSearchHistory,
    getUnitPrice,
  } = useStore();
  const t = TRANSLATIONS[state.language];

  const [announcementVisible, setAnnouncementVisible] = useState(true);
  const [searchQuery, setSearchQuery] = useState(route.search || '');
  const [searchCategory, setSearchCategory] = useState('all');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMega, setOpenMega] = useState<CategoryGroup | null>(null);
  const [finderOpen, setFinderOpen] = useState(false);

  // Mobile model finder state
  const [finderBrand, setFinderBrand] = useState('');
  const [finderModel, setFinderModel] = useState('');
  const [finderCategory, setFinderCategory] = useState('');

  const searchRef = useRef<HTMLDivElement>(null);

  const brandOptions = Object.keys(MODEL_FINDER_MAP);
  const modelOptions = finderBrand ? MODEL_FINDER_MAP[finderBrand] || [] : [];

  const liveSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return state.products
      .filter((p) => {
        const matchesCat = searchCategory === 'all' || p.category === searchCategory || p.group === searchCategory;
        if (!matchesCat) return false;
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.model.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q)
        );
      })
      .slice(0, 6);
  }, [searchQuery, searchCategory, state.products]);

  const submitSearch = (e?: React.FormEvent, overrideTerm?: string) => {
    if (e) e.preventDefault();
    const term = (overrideTerm ?? searchQuery).trim();
    if (term) addSearchHistory(term);
    setSearchFocused(false);
    setMobileMenuOpen(false);
    navigate({
      path: '/shop',
      search: term || undefined,
      category: searchCategory !== 'all' ? searchCategory : undefined,
    });
  };

  const handleModelFind = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({
      path: '/shop',
      brand: finderBrand || undefined,
      model: finderModel || undefined,
      category: finderCategory || undefined,
    });
    setFinderOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 no-print">
      {/* Layer 1: Slim Announcement Bar */}
      {announcementVisible && (
        <div className="bg-[#0B1F3A] text-white/95 text-[12px]">
          <div className="max-w-7xl mx-auto px-4 lg:px-6 h-9 flex items-center justify-between gap-4">
            <p className="truncate font-normal">
              {state.settings.announcement || t.welcomeBar}
            </p>
            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() => navigate({ path: '/contact' })}
                className="hidden sm:inline-flex items-center gap-1.5 hover:text-[#93C5FD] transition-colors whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{state.settings.phone}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate({ path: '/contact' })}
                className="hidden md:inline-flex items-center gap-1.5 hover:text-[#93C5FD] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={() => setLanguage(state.language === 'en' ? 'ur' : 'en')}
                className="inline-flex items-center gap-1 font-medium hover:text-[#93C5FD] transition-colors whitespace-nowrap"
                aria-label="Toggle language"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{state.language === 'en' ? 'اردو' : 'English'}</span>
              </button>
              <button
                type="button"
                onClick={() => setAnnouncementVisible(false)}
                className="text-white/60 hover:text-white transition-colors"
                aria-label="Dismiss announcement"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Layer 2: Main Header */}
      <div className="max-w-7xl mx-auto px-4 lg:px-6 py-3 flex items-center justify-between gap-4 lg:gap-6">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-[#0B1F3A] hover:bg-slate-50"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => navigate({ path: '/' })}
            className="text-left focus-visible:outline-none"
          >
            <BrandLogo />
          </button>
        </div>

        {/* Center: Search Bar with Category Dropdown & Live Suggestions */}
        <div className="hidden md:block flex-1 max-w-2xl relative" ref={searchRef}>
          <form
            onSubmit={submitSearch}
            className="flex items-stretch rounded-lg border border-slate-300 bg-[#F4F6F9] focus-within:bg-white focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/15 transition-colors overflow-hidden"
          >
            <select
              value={searchCategory}
              onChange={(e) => setSearchCategory(e.target.value)}
              aria-label="Search category"
              className="bg-transparent border-e border-slate-300 px-3 text-[13px] font-medium text-slate-700 focus:outline-none max-w-[155px] truncate cursor-pointer"
            >
              <option value="all">{t.allCategories}</option>
              <option value="phones">Mobile Phones</option>
              <option value="accessories">Accessories</option>
              <option value="parts">Spare Parts</option>
              <option value="gadgets">Smart Gadgets</option>
              {state.categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              placeholder={t.searchPlaceholder}
              className="flex-1 bg-transparent px-3.5 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-2 text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="bg-[#0B1F3A] hover:bg-[#112B50] text-white px-5 text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 whitespace-nowrap"
            >
              <Search className="w-4 h-4" />
              <span>{t.searchBtn}</span>
            </button>
          </form>

          {/* Live Suggestions / History Dropdown */}
          {searchFocused && (liveSuggestions.length > 0 || state.searchHistory.length > 0 || searchQuery.trim()) && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden z-50">
              {searchQuery.trim() ? (
                liveSuggestions.length > 0 ? (
                  <div>
                    <div className="px-3.5 py-2 text-[11px] font-medium text-slate-500 border-b border-slate-100">
                      Matching Products
                    </div>
                    {liveSuggestions.map((p) => {
                      const { price, isDealer } = getUnitPrice(p);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            addSearchHistory(p.name);
                            setSearchFocused(false);
                            navigate({ path: '/product', productId: p.id });
                          }}
                          className="w-full px-3.5 py-2.5 flex items-center gap-3 hover:bg-[#F4F6F9] text-start border-b border-slate-50 last:border-b-0 transition-colors"
                        >
                          <ResilientImage
                            src={p.images[0]}
                            alt={p.name}
                            className="w-10 h-10 rounded object-cover shrink-0 bg-[#F4F6F9]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[13px] font-semibold text-[#0B1F3A] truncate">{p.name}</p>
                            <p className="text-[12px] text-slate-500 truncate">
                              {p.brand} · {p.model} · {p.sku}
                            </p>
                          </div>
                          <div className="text-end shrink-0">
                            <p className="text-[13px] font-mono font-semibold text-[#0B1F3A] tabular-nums">
                              {formatPKR(price)}
                            </p>
                            {isDealer && (
                              <span className="text-[11px] text-[#2563EB] font-medium">Dealer</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        submitSearch();
                      }}
                      className="w-full py-2.5 text-[13px] font-semibold text-[#2563EB] bg-[#F4F6F9] hover:bg-[#EAEFF5] transition-colors"
                    >
                      View all results for &ldquo;{searchQuery.trim()}&rdquo;
                    </button>
                  </div>
                ) : (
                  <div className="px-4 py-6 text-center">
                    <p className="text-[13px] font-medium text-slate-700">
                      No direct match for &ldquo;{searchQuery.trim()}&rdquo;
                    </p>
                    <p className="text-[12px] text-slate-500 mt-1">
                      Try searching by brand (Apple, Samsung, Infinix) or SKU code.
                    </p>
                  </div>
                )
              ) : (
                <div>
                  <div className="px-3.5 py-2 flex items-center justify-between border-b border-slate-100">
                    <span className="text-[11px] font-medium text-slate-500">Recent Searches</span>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        clearSearchHistory();
                      }}
                      className="text-[11px] font-medium text-[#2563EB] hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 p-3">
                    {state.searchHistory.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setSearchQuery(term);
                          submitSearch(undefined, term);
                        }}
                        className="px-2.5 py-1 text-[12px] rounded-md bg-[#F4F6F9] hover:bg-[#EAEFF5] text-slate-700 transition-colors"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Utility Icons */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate({ path: '/account' })}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-slate-700 hover:bg-[#F4F6F9] hover:text-[#0B1F3A] transition-colors whitespace-nowrap"
          >
            {currentUser ? <ProfileAvatar size="xs" alt="Account profile" /> : <User className="w-[18px] h-[18px]" />}
            <span className="hidden xl:inline">{currentUser ? currentUser.name.split(' ')[0] : t.signIn}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ path: '/wishlist' })}
            className="relative inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-slate-700 hover:bg-[#F4F6F9] hover:text-[#0B1F3A] transition-colors whitespace-nowrap"
            aria-label={t.wishlist}
          >
            <Heart className="w-[18px] h-[18px]" />
            <span className="hidden xl:inline">{t.wishlist}</span>
            {wishlistCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 inline-flex items-center justify-center rounded-full bg-[#0B1F3A] text-white text-[11px] font-mono tabular-nums">
                {wishlistCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => navigate({ path: '/cart' })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[13px] font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors whitespace-nowrap"
          >
            <ShoppingCart className="w-[18px] h-[18px]" />
            <span className="hidden sm:inline">{t.cart}</span>
            <span className="min-w-[20px] h-[20px] px-1 inline-flex items-center justify-center rounded bg-white/20 text-white text-[11px] font-mono tabular-nums">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="md:hidden px-4 pb-3">
        <form
          onSubmit={submitSearch}
          className="flex items-stretch rounded-lg border border-slate-300 bg-[#F4F6F9] overflow-hidden"
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="flex-1 bg-transparent px-3 py-2 text-[14px] text-slate-900 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            className="bg-[#0B1F3A] text-white px-4 inline-flex items-center justify-center"
            aria-label={t.searchBtn}
          >
            <Search className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Layer 3: Desktop Navigation Bar with Mega Menus */}
      <nav
        className="hidden lg:block border-t border-slate-200 bg-white relative"
        onMouseLeave={() => setOpenMega(null)}
      >
        <div className="max-w-7xl mx-auto px-4 lg:px-6 flex items-center justify-between gap-4 h-11">
          <div className="flex items-center gap-6 text-[13px] font-medium text-slate-700">
            <button
              type="button"
              onClick={() => navigate({ path: '/' })}
              className={`hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 py-2.5 border-b-2 ${
                route.path === '/' ? 'border-[#2563EB] text-[#0B1F3A] font-semibold' : 'border-transparent'
              }`}
            >
              {t.navHome}
            </button>

            {MEGA_GROUPS.map((g) => (
              <div
                key={g.key}
                className="relative"
                onMouseEnter={() => setOpenMega(g.key)}
              >
                <button
                  type="button"
                  onClick={() => navigate({ path: '/shop', category: g.key })}
                  className={`inline-flex items-center gap-1 hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 py-2.5 border-b-2 ${
                    route.category === g.key ? 'border-[#2563EB] text-[#0B1F3A] font-semibold' : 'border-transparent'
                  }`}
                >
                  <span>{t[g.labelKey]}</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-60" />
                </button>
              </div>
            ))}

            <button
              type="button"
              onClick={() => navigate({ path: '/shop', newArrivals: true })}
              className={`hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 py-2.5 border-b-2 ${
                route.newArrivals ? 'border-[#2563EB] text-[#0B1F3A] font-semibold' : 'border-transparent'
              }`}
            >
              {t.navNew}
            </button>
            <button
              type="button"
              onClick={() => navigate({ path: '/orders' })}
              className={`hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 py-2.5 border-b-2 ${
                route.path === '/orders' ? 'border-[#2563EB] text-[#0B1F3A] font-semibold' : 'border-transparent'
              }`}
            >
              {t.navOrders}
            </button>
            <button
              type="button"
              onClick={() => navigate({ path: '/quotations' })}
              className={`hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 py-2.5 border-b-2 ${
                route.path === '/quotations' ? 'border-[#2563EB] text-[#0B1F3A] font-semibold' : 'border-transparent'
              }`}
            >
              {t.navQuotations}
            </button>
            <button
              type="button"
              onClick={() => navigate({ path: '/contact' })}
              className={`hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 py-2.5 border-b-2 ${
                route.path === '/contact' ? 'border-[#2563EB] text-[#0B1F3A] font-semibold' : 'border-transparent'
              }`}
            >
              {t.navContact}
            </button>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setFinderOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#0B1F3A] hover:text-[#2563EB] transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{t.finderTitle}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate({ path: '/seller' })}
              className={`text-[12px] font-semibold px-2.5 py-1 rounded border transition-colors whitespace-nowrap ${
                route.path === '/seller'
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'border-slate-300 text-slate-700 hover:border-[#2563EB] hover:text-[#2563EB]'
              }`}
            >
              {t.navSeller}
            </button>
            <button
              type="button"
              onClick={() => navigate({ path: '/admin' })}
              className={`text-[12px] font-semibold px-2.5 py-1 rounded border transition-colors whitespace-nowrap ${
                route.path === '/admin'
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : isAdmin
                  ? 'border-[#2563EB] text-[#2563EB] hover:bg-[#EFF6FF]'
                  : 'border-slate-300 text-slate-700 hover:border-[#0B1F3A] hover:text-[#0B1F3A]'
              }`}
            >
              {t.navAdmin}
            </button>
          </div>
        </div>

        {/* Mega Menu Dropdown Panel */}
        {openMega && (
          <div className="absolute left-0 right-0 top-full bg-white border-t border-b border-slate-200 shadow-lg z-50">
            <div className="max-w-7xl mx-auto px-6 py-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[14px] font-semibold text-[#0B1F3A] capitalize">
                  {openMega === 'phones'
                    ? 'Mobile Phones by Brand'
                    : openMega === 'accessories'
                    ? 'Mobile Accessories'
                    : openMega === 'parts'
                    ? 'Repair & Spare Parts'
                    : 'Smart Gadgets & Audio'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    navigate({ path: '/shop', category: openMega });
                    setOpenMega(null);
                  }}
                  className="text-[13px] font-semibold text-[#2563EB] hover:underline"
                >
                  Browse all in section →
                </button>
              </div>
              <div className="grid grid-cols-4 gap-4">
                {state.categories
                  .filter((c) => c.group === openMega)
                  .map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        navigate({ path: '/shop', category: cat.slug });
                        setOpenMega(null);
                      }}
                      className="flex items-start gap-3 p-3 rounded-lg hover:bg-[#F4F6F9] text-start transition-colors"
                    >
                      <span className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                        <CategoryIcon name={cat.iconName} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#0B1F3A] truncate">{cat.name}</p>
                        <p className="text-[12px] text-slate-500 line-clamp-1 mt-0.5">{cat.description}</p>
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Layer 4: Mobile Model Finder Bar (Visible on desktop home or toggled on any page) */}
      {(finderOpen || route.path === '/') && (
        <div className="hidden lg:block bg-[#F4F6F9] border-t border-slate-200">
          <form
            onSubmit={handleModelFind}
            className="max-w-7xl mx-auto px-6 py-2.5 flex items-center gap-3"
          >
            <span className="text-[12px] font-semibold text-[#0B1F3A] whitespace-nowrap shrink-0">
              {t.finderTitle}
            </span>
            <select
              value={finderBrand}
              onChange={(e) => {
                setFinderBrand(e.target.value);
                setFinderModel('');
              }}
              aria-label={t.finderBrand}
              className="flex-1 bg-white border border-slate-300 rounded-md px-3 py-1.5 text-[13px] text-slate-800 focus:border-[#2563EB] focus:outline-none"
            >
              <option value="">{t.finderBrand}</option>
              {brandOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <select
              value={finderModel}
              onChange={(e) => setFinderModel(e.target.value)}
              disabled={!finderBrand}
              aria-label={t.finderModel}
              className="flex-1 bg-white border border-slate-300 rounded-md px-3 py-1.5 text-[13px] text-slate-800 focus:border-[#2563EB] focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
            >
              <option value="">{t.finderModel}</option>
              {modelOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <select
              value={finderCategory}
              onChange={(e) => setFinderCategory(e.target.value)}
              aria-label={t.finderCategory}
              className="flex-1 bg-white border border-slate-300 rounded-md px-3 py-1.5 text-[13px] text-slate-800 focus:border-[#2563EB] focus:outline-none"
            >
              <option value="">{t.finderCategory}</option>
              {state.categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="bg-[#0B1F3A] hover:bg-[#112B50] text-white px-4 py-1.5 rounded-md text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {t.finderSubmit}
            </button>
          </form>
        </div>
      )}

      {/* Mobile Collapsible Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white max-h-[75vh] overflow-y-auto px-4 py-4 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: t.navHome, route: { path: '/' as const } },
              { label: t.navPhones, route: { path: '/shop' as const, category: 'phones' } },
              { label: t.navAccessories, route: { path: '/shop' as const, category: 'accessories' } },
              { label: t.navParts, route: { path: '/shop' as const, category: 'parts' } },
              { label: t.navGadgets, route: { path: '/shop' as const, category: 'gadgets' } },
              { label: t.navNew, route: { path: '/shop' as const, newArrivals: true } },
              { label: t.navOrders, route: { path: '/orders' as const } },
              { label: t.navQuotations, route: { path: '/quotations' as const } },
              { label: t.navContact, route: { path: '/contact' as const } },
              { label: t.navSeller, route: { path: '/seller' as const } },
              { label: t.navAdmin, route: { path: '/admin' as const } },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  navigate(item.route);
                  setMobileMenuOpen(false);
                }}
                className="px-3 py-2.5 rounded-lg bg-[#F4F6F9] hover:bg-[#EAEFF5] text-[13px] font-medium text-[#0B1F3A] text-start"
              >
                {item.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleModelFind} className="pt-3 border-t border-slate-200 space-y-2.5">
            <p className="text-[12px] font-semibold text-[#0B1F3A]">{t.finderTitle}</p>
            <select
              value={finderBrand}
              onChange={(e) => {
                setFinderBrand(e.target.value);
                setFinderModel('');
              }}
              className="w-full bg-[#F4F6F9] border border-slate-300 rounded-md px-3 py-2 text-[13px]"
            >
              <option value="">{t.finderBrand}</option>
              {brandOptions.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <select
              value={finderModel}
              onChange={(e) => setFinderModel(e.target.value)}
              disabled={!finderBrand}
              className="w-full bg-[#F4F6F9] border border-slate-300 rounded-md px-3 py-2 text-[13px] disabled:opacity-50"
            >
              <option value="">{t.finderModel}</option>
              {modelOptions.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <button
              type="submit"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full bg-[#0B1F3A] text-white py-2.5 rounded-md text-[13px] font-semibold"
            >
              {t.finderSubmit}
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
