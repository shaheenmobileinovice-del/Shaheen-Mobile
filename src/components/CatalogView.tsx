import React, { useMemo, useState } from 'react';
import { ChevronRight, Filter, RotateCcw, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';

type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'popularity' | 'name';

export function CatalogView() {
  const { state, route, navigate, getUnitPrice } = useStore();

  const [selectedBrand, setSelectedBrand] = useState(route.brand || '');
  const [selectedModel, setSelectedModel] = useState(route.model || '');
  const [selectedCategory, setSelectedCategory] = useState(route.category || '');
  const [maxPrice, setMaxPrice] = useState<number>(400000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('popularity');
  const [visibleCount, setVisibleCount] = useState(8);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Sync external route query changes
  React.useEffect(() => {
    setSelectedCategory(route.category || '');
    setSelectedBrand(route.brand || '');
    setSelectedModel(route.model || '');
    setVisibleCount(8);
  }, [route.category, route.brand, route.model, route.search, route.newArrivals]);

  const brands = useMemo(
    () => Array.from(new Set(state.products.map((p) => p.brand))).sort(),
    [state.products]
  );

  const models = useMemo(
    () =>
      Array.from(
        new Set(state.products.flatMap((p) => [p.model, ...p.compatibleModels]))
      ).sort(),
    [state.products]
  );

  const filtered = useMemo(() => {
    const q = (route.search || '').trim().toLowerCase();
    const list = state.products.filter((p) => {
      if (route.newArrivals && !p.isNewArrival) return false;
      if (selectedCategory) {
        if (selectedCategory === 'phones' || selectedCategory === 'accessories' || selectedCategory === 'parts' || selectedCategory === 'gadgets') {
          if (p.group !== selectedCategory) return false;
        } else if (p.category !== selectedCategory) {
          return false;
        }
      }
      if (selectedBrand && p.brand !== selectedBrand) return false;
      if (selectedModel && p.model !== selectedModel && !p.compatibleModels.includes(selectedModel)) {
        return false;
      }
      if (inStockOnly && p.stock <= 0) return false;
      const { price } = getUnitPrice(p);
      if (price > maxPrice) return false;
      if (q) {
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.model.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q) ||
          p.compatibleModels.some((m) => m.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return getUnitPrice(a).price - getUnitPrice(b).price;
      if (sortBy === 'price-desc') return getUnitPrice(b).price - getUnitPrice(a).price;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
      return b.popularity - a.popularity;
    });
  }, [state.products, route.search, route.newArrivals, selectedCategory, selectedBrand, selectedModel, inStockOnly, maxPrice, sortBy, getUnitPrice]);

  const activeCategoryName = useMemo(() => {
    if (route.newArrivals) return 'New Arrivals';
    if (!selectedCategory) return route.search ? `Search: "${route.search}"` : 'All Products';
    if (selectedCategory === 'phones') return 'Mobile Phones';
    if (selectedCategory === 'accessories') return 'Accessories';
    if (selectedCategory === 'parts') return 'Spare Parts';
    if (selectedCategory === 'gadgets') return 'Smart Gadgets';
    return state.categories.find((c) => c.slug === selectedCategory)?.name || selectedCategory;
  }, [selectedCategory, route.search, route.newArrivals, state.categories]);

  const resetFilters = () => {
    setSelectedCategory('');
    setSelectedBrand('');
    setSelectedModel('');
    setMaxPrice(400000);
    setInStockOnly(false);
    navigate({ path: '/shop' });
  };

  const FiltersPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-[15px] font-semibold text-[#0B1F3A]">Filters</h2>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#2563EB] hover:underline"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* Category */}
      <div>
        <h3 className="text-[12px] font-semibold text-slate-700 mb-2">Category</h3>
        <div className="space-y-1 max-h-56 overflow-y-auto pe-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('')}
            className={`w-full text-start px-2.5 py-1.5 rounded text-[13px] transition-colors ${
              selectedCategory === '' ? 'bg-[#0B1F3A] text-white font-medium' : 'text-slate-700 hover:bg-[#F4F6F9]'
            }`}
          >
            All Categories
          </button>
          {(['phones', 'accessories', 'parts', 'gadgets'] as const).map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => setSelectedCategory(grp)}
              className={`w-full text-start px-2.5 py-1.5 rounded text-[13px] capitalize transition-colors ${
                selectedCategory === grp ? 'bg-[#0B1F3A] text-white font-medium' : 'text-slate-700 hover:bg-[#F4F6F9]'
              }`}
            >
              {grp === 'phones' ? 'Mobile Phones' : grp === 'parts' ? 'Spare Parts' : grp === 'gadgets' ? 'Smart Gadgets' : 'Accessories'}
            </button>
          ))}
          <div className="border-t border-slate-200 my-2" />
          {state.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`w-full text-start px-2.5 py-1.5 rounded text-[13px] transition-colors truncate ${
                selectedCategory === cat.slug ? 'bg-[#EFF6FF] text-[#2563EB] font-semibold' : 'text-slate-600 hover:bg-[#F4F6F9]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Brand */}
      <div>
        <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">Brand</label>
        <select
          value={selectedBrand}
          onChange={(e) => setSelectedBrand(e.target.value)}
          className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-[13px] focus:border-[#2563EB] focus:outline-none"
        >
          <option value="">All Brands</option>
          {brands.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
      </div>

      {/* Model compatibility */}
      <div>
        <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">Model / Compatibility</label>
        <select
          value={selectedModel}
          onChange={(e) => setSelectedModel(e.target.value)}
          className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-[13px] focus:border-[#2563EB] focus:outline-none"
        >
          <option value="">All Models</option>
          {models.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      {/* Max Price */}
      <div>
        <div className="flex items-center justify-between text-[12px] mb-1.5">
          <span className="font-semibold text-slate-700">Max Price</span>
          <span className="font-mono text-[#0B1F3A] tabular-nums">
            PKR {maxPrice.toLocaleString('en-PK')}
          </span>
        </div>
        <input
          type="range"
          min={2000}
          max={400000}
          step={2000}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#2563EB]"
        />
      </div>

      {/* Availability */}
      <label className="flex items-center gap-2 text-[13px] text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => setInStockOnly(e.target.checked)}
          className="rounded border-slate-300 accent-[#2563EB]"
        />
        <span>In stock only</span>
      </label>
    </div>
  );

  return (
    <div className="bg-[#F4F6F9] min-h-[70vh] py-8">
      <div className="max-w-7xl mx-auto px-4 lg:px-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-[12px] text-slate-500 mb-4" aria-label="Breadcrumb">
          <button type="button" onClick={() => navigate({ path: '/' })} className="hover:text-[#0B1F3A]">
            Home
          </button>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-[#0B1F3A] font-medium">{activeCategoryName}</span>
        </nav>

        {/* Page Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h1 className="font-display text-[28px] font-bold text-[#0B1F3A] tracking-tight">
              {activeCategoryName}
            </h1>
            <p className="text-[13px] text-slate-600 mt-1 tabular-nums">
              Showing {Math.min(visibleCount, filtered.length)} of {filtered.length} products
              {selectedModel ? ` · Compatible with ${selectedModel}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-[13px] font-medium text-[#0B1F3A] inline-flex items-center gap-1.5"
            >
              <Filter className="w-4 h-4" />
              <span>Filters</span>
            </button>

            <label className="text-[12px] text-slate-600 hidden sm:inline">Sort by:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px] font-medium text-[#0B1F3A] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="popularity">Popularity</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 sticky top-36">
            {FiltersPanel}
          </aside>

          {/* Grid */}
          <div className="lg:col-span-9">
            {filtered.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
                <h3 className="font-display text-[18px] font-semibold text-[#0B1F3A]">No matching products</h3>
                <p className="text-[14px] text-slate-600 mt-1.5">
                  Try widening your price range, clearing the model filter, or searching another term.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-[13px] font-semibold hover:bg-[#2563EB] transition-colors"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filtered.slice(0, visibleCount).map((product) => (
                    <ProductCard key={product.id} product={product} compact />
                  ))}
                </div>

                {visibleCount < filtered.length && (
                  <div className="mt-8 text-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + 8)}
                      className="h-11 px-7 rounded-lg bg-white border border-slate-300 hover:border-[#0B1F3A] text-[#0B1F3A] text-[13px] font-semibold transition-colors"
                    >
                      Load More Products ({filtered.length - visibleCount} remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#071528]/50 flex justify-end lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-80 max-w-full bg-white h-full overflow-y-auto p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
              <span className="font-display font-semibold text-[#0B1F3A]">Refine Catalog</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1 text-slate-500"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FiltersPanel}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 w-full h-11 rounded-lg bg-[#2563EB] text-white text-[13px] font-semibold"
            >
              Show {filtered.length} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
