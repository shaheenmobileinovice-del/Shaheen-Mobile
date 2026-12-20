import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Layers,
  Lock,
  MessageCircle,
  ShieldCheck,
  Star,
  Store,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { PAKISTAN_CITIES } from '../data/seed';
import { useStore } from '../context/StoreContext';
import { TRANSLATIONS } from '../lib/i18n';
import { buildWhatsAppLink, formatShortDate } from '../lib/format';
import { CategoryIcon, ResilientImage } from './Media';
import { ProductCard } from './ProductCard';
import type { NewsItem } from '../types';

export function HomeView() {
  const { state, isAdmin, navigate, applyDealer, applySeller, subscribeNewsletter } = useStore();
  const t = TRANSLATIONS[state.language];

  const [slideIdx, setSlideIdx] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);
  const [showAllCats, setShowAllCats] = useState(false);
  const [activeNews, setActiveNews] = useState<NewsItem | null>(null);
  const [partnerMode, setPartnerMode] = useState<'dealer' | 'seller'>('dealer');
  const carouselRef = useRef<HTMLDivElement>(null);

  const slides = state.banners;

  useEffect(() => {
    if (sliderPaused || slides.length <= 1) return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [sliderPaused, slides.length]);

  const activeSlide = slides[slideIdx % slides.length];

  // Dealer / Seller form state
  const [dealerForm, setDealerForm] = useState({
    businessName: '',
    ownerName: '',
    phone: '',
    whatsapp: '',
    city: 'Lahore',
    address: '',
    businessType: 'Retail Shop',
    email: '',
    password: '',
  });
  const [dealerMsg, setDealerMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const visibleCategories = showAllCats ? state.categories : state.categories.slice(0, 12);
  const featuredProducts = state.products.filter((p) => p.isFeatured).slice(0, 10);
  const latestArrivals = [...state.products]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4);
  const bestSellers = [...state.products]
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, 4);
  const specialOffers = state.products
    .filter((p) => p.previousPrice && p.previousPrice > p.retailPrice)
    .slice(0, 4);
  const accessoryProducts = state.products
    .filter((p) => p.group === 'accessories' || p.group === 'gadgets')
    .slice(0, 4);
  const sparePartProducts = state.products.filter((p) => p.group === 'parts').slice(0, 4);
  const approvedSellers = state.users.filter((u) => u.role === 'seller' && u.sellerStatus === 'approved');

  const waLink = buildWhatsAppLink(
    state.settings.whatsapp,
    `Hello ${state.settings.storeName}, I would like to enquire about retail or wholesale products.`
  );

  const scrollShelf = (dir: 'prev' | 'next') => {
    carouselRef.current?.scrollBy({ left: dir === 'next' ? 320 : -320, behavior: 'smooth' });
  };

  const handleSlideCta = (target?: string) => {
    if (!target) {
      navigate({ path: '/shop' });
    } else if (target === 'seller') {
      navigate({ path: '/seller' });
    } else {
      navigate({ path: '/shop', category: target });
    }
  };

  const handleDealerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealerForm.businessName || !dealerForm.ownerName || !dealerForm.email || dealerForm.password.length < 4) {
      setDealerMsg({ type: 'error', text: 'Please fill all required fields (password at least 4 characters).' });
      return;
    }
    const res =
      partnerMode === 'seller'
        ? applySeller({
            shopName: dealerForm.businessName,
            ownerName: dealerForm.ownerName,
            phone: dealerForm.phone,
            whatsapp: dealerForm.whatsapp,
            city: dealerForm.city,
            address: dealerForm.address,
            email: dealerForm.email,
            password: dealerForm.password,
          })
        : applyDealer(dealerForm);
    if (!res.ok) {
      setDealerMsg({ type: 'error', text: res.error || 'Could not submit application.' });
      return;
    }
    setDealerMsg({
      type: 'success',
      text:
        partnerMode === 'seller'
          ? 'Seller application submitted. Once approved by Admin, you can list products in Seller Center.'
          : 'Application received. Your dealer account is pending admin approval before wholesale pricing unlocks.',
    });
    setDealerForm({
      businessName: '',
      ownerName: '',
      phone: '',
      whatsapp: '',
      city: 'Lahore',
      address: '',
      businessType: 'Retail Shop',
      email: '',
      password: '',
    });
  };

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    const res = subscribeNewsletter(newsletterEmail);
    setNewsletterStatus(res);
    if (res.ok) setNewsletterEmail('');
  };

  return (
    <div className="bg-white">
      {/* SECTION 1: Automatic Promotional Hero Slider */}
      {activeSlide && (
        <section
          className="relative bg-[#02050B] text-white overflow-hidden"
          onMouseEnter={() => setSliderPaused(true)}
          onMouseLeave={() => setSliderPaused(false)}
        >
          {activeSlide.isFullGraphic ? (
            <div className="relative w-full">
              <button
                type="button"
                onClick={() => handleSlideCta(activeSlide.primaryCategory)}
                className="block w-full bg-[#02050B] focus-visible:outline-none cursor-pointer"
                aria-label={activeSlide.headline}
              >
                <ResilientImage
                  src={activeSlide.image}
                  alt={activeSlide.headline}
                  loading="eager"
                  className="w-full h-auto max-h-[520px] object-contain mx-auto block"
                />
              </button>

              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)}
                    aria-label="Previous banner"
                    className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-black/55 hover:bg-[#1D4ED8] text-white border border-white/25 absolute start-4 top-1/2 -translate-y-1/2 transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
                    aria-label="Next banner"
                    className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-black/55 hover:bg-[#1D4ED8] text-white border border-white/25 absolute end-4 top-1/2 -translate-y-1/2 transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="relative">
              <div className="absolute inset-0">
                <ResilientImage
                  src={activeSlide.image}
                  alt={activeSlide.headline}
                  loading="eager"
                  className="w-full h-full object-cover object-right opacity-85 transition-opacity duration-500"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-r from-[#050811] via-[#050811]/85 to-[#0B1F3A]/20"
                  aria-hidden="true"
                />
              </div>

              <div className="relative max-w-7xl mx-auto px-4 lg:px-6 py-16 lg:py-24">
                <div className="max-w-xl">
                  <p className="text-[13px] font-medium text-[#38BDF8] tracking-wide mb-3">
                    {activeSlide.eyebrow}
                  </p>
                  <h1
                    className="font-display font-extrabold text-white tracking-tight leading-[1.08]"
                    style={{ fontSize: 'clamp(2.1rem, 4.1vw, 3.45rem)', textWrap: 'balance' }}
                  >
                    {activeSlide.headline}
                  </h1>
                  <p className="mt-4 text-[16px] text-slate-200 leading-relaxed max-w-lg">
                    {activeSlide.subtitle}
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleSlideCta(activeSlide.primaryCategory)}
                      className="h-11 px-6 rounded-lg bg-[#1D4ED8] hover:bg-[#0EA5E9] text-white text-[14px] font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <span>{activeSlide.primaryLabel}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSlideCta(activeSlide.secondaryCategory)}
                      className="h-11 px-6 rounded-lg border border-slate-400/50 hover:bg-white/10 text-white text-[14px] font-semibold transition-colors whitespace-nowrap"
                    >
                      {activeSlide.secondaryLabel}
                    </button>
                  </div>
                  <p className="mt-6 text-[12px] text-slate-300">{t.sampleNotice}</p>
                </div>
              </div>

              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)}
                    aria-label="Previous banner"
                    className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-black/45 hover:bg-[#1D4ED8] text-white border border-white/20 absolute start-4 top-1/2 -translate-y-1/2 transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
                    aria-label="Next banner"
                    className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-black/45 hover:bg-[#1D4ED8] text-white border border-white/20 absolute end-4 top-1/2 -translate-y-1/2 transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          )}

          {/* Unobtrusive bottom strip for pagination dots & quick CTAs */}
          {(slides.length > 1 || isAdmin) && (
            <div className="bg-[#040812] border-t border-white/10">
              <div className="max-w-7xl mx-auto px-4 lg:px-6 h-10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  {slides.length > 1 &&
                    slides.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSlideIdx(idx)}
                        aria-label={`Show slide ${idx + 1}`}
                        className={`h-2 rounded-full transition-all ${
                          idx === slideIdx ? 'w-7 bg-[#38BDF8]' : 'w-2 bg-white/40 hover:bg-white/75'
                        }`}
                      />
                    ))}
                </div>
                <div className="flex items-center gap-3 text-[12px] font-semibold">
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => navigate({ path: '/admin', tab: 'banners' })}
                      className="text-amber-300 hover:text-white transition-colors whitespace-nowrap"
                    >
                      Edit Cover
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleSlideCta(activeSlide.primaryCategory)}
                    className="text-[#38BDF8] hover:text-white transition-colors whitespace-nowrap"
                  >
                    {activeSlide.primaryLabel} →
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSlideCta(activeSlide.secondaryCategory)}
                    className="hidden sm:inline text-slate-300 hover:text-white transition-colors whitespace-nowrap"
                  >
                    {activeSlide.secondaryLabel}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* SECTION 2: Shop by Categories */}
      <section className="max-w-7xl mx-auto px-4 lg:px-6 py-12 lg:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-display text-[26px] font-bold text-[#0B1F3A] tracking-tight">
              Shop by Categories
            </h2>
            <p className="text-[14px] text-slate-600 mt-1">
              Apple iPhones, Android mobiles, accessories, smart watches, and repair spare parts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAllCats((v) => !v)}
            className="text-[13px] font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>{showAllCats ? t.showLess : `${t.viewAllCategories} (${state.categories.length})`}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {visibleCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate({ path: '/shop', category: cat.slug })}
              className="group bg-[#F4F6F9] hover:bg-white border border-slate-200/70 hover:border-[#1D4ED8] rounded-xl p-3.5 text-center flex flex-col items-center justify-center gap-2.5 transition-all duration-150"
            >
              <span className="w-10 h-10 rounded-lg bg-white group-hover:bg-[#1D4ED8] text-[#0B1F3A] group-hover:text-white border border-slate-200 flex items-center justify-center transition-colors">
                <CategoryIcon name={cat.iconName} className="w-5 h-5" />
              </span>
              <span className="text-[12.5px] font-semibold text-[#0B1F3A] leading-snug line-clamp-2">
                {cat.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 3: Featured Products Carousel */}
      <section className="bg-[#F4F6F9] border-y border-slate-200 py-12 lg:py-14">
        <div className="max-w-7xl mx-auto px-4 lg:px-6">
          <div className="flex items-end justify-between gap-4 mb-7">
            <div>
              <h2 className="font-display text-[25px] font-bold text-[#0B1F3A] tracking-tight">
                {t.featuredTitle}
              </h2>
              <p className="text-[14px] text-slate-600 mt-1">{t.featuredSubtitle}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => scrollShelf('prev')}
                aria-label="Scroll left"
                className="w-9 h-9 rounded-lg border border-slate-300 bg-white hover:border-[#0B1F3A] text-[#0B1F3A] inline-flex items-center justify-center"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollShelf('next')}
                aria-label="Scroll right"
                className="w-9 h-9 rounded-lg border border-slate-300 bg-white hover:border-[#0B1F3A] text-[#0B1F3A] inline-flex items-center justify-center"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div ref={carouselRef} className="flex gap-4 overflow-x-auto no-scrollbar pb-2 snap-x snap-mandatory">
            {featuredProducts.map((product) => (
              <div key={product.id} className="w-[260px] sm:w-[272px] shrink-0 snap-start flex flex-col">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: Latest Arrivals & Best Selling */}
      <section className="max-w-7xl mx-auto px-4 lg:px-6 py-12 lg:py-14 space-y-14">
        <div>
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-[24px] font-bold text-[#0B1F3A]">Latest Arrivals</h2>
              <p className="text-[13px] text-slate-600 mt-0.5">Newly added smartphones, accessories, and spare parts.</p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ path: '/shop', newArrivals: true })}
              className="text-[13px] font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              View all →
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {latestArrivals.map((p) => (
              <ProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-[24px] font-bold text-[#0B1F3A]">Best Selling Products</h2>
              <p className="text-[13px] text-slate-600 mt-0.5">Most requested items by retail buyers and repair shops.</p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ path: '/shop' })}
              className="text-[13px] font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              Browse catalog →
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5: Special Offers & Discounts */}
      {specialOffers.length > 0 && (
        <section className="bg-[#050811] text-white py-12 lg:py-14">
          <div className="max-w-7xl mx-auto px-4 lg:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
              <div>
                <p className="text-[12px] font-medium text-[#38BDF8]">Limited Inventory Pricing</p>
                <h2 className="font-display text-[25px] font-bold text-white mt-0.5">
                  Special Offers &amp; Discount Deals
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate({ path: '/shop' })}
                className="text-[13px] font-semibold text-[#38BDF8] hover:text-white transition-colors whitespace-nowrap"
              >
                Explore all deals →
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {specialOffers.map((p) => (
                <ProductCard key={p.id} product={p} compact />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 6: Mobile Accessories & Mobile Spare Parts */}
      <section className="max-w-7xl mx-auto px-4 lg:px-6 py-12 lg:py-14 space-y-14">
        <div>
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-[24px] font-bold text-[#0B1F3A]">Mobile Accessories &amp; Smart Gear</h2>
              <p className="text-[13px] text-slate-600 mt-0.5">Chargers, braided cables, earbuds, covers, and smart watches.</p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ path: '/shop', category: 'accessories' })}
              className="text-[13px] font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              All accessories →
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {accessoryProducts.map((p) => (
              <ProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-[24px] font-bold text-[#0B1F3A]">Mobile Spare Parts</h2>
              <p className="text-[13px] text-slate-600 mt-0.5">LCD displays, batteries, charging flex, connectors, and workshop parts.</p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ path: '/shop', category: 'parts' })}
              className="text-[13px] font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              All spare parts →
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {sparePartProducts.map((p) => (
              <ProductCard key={p.id} product={p} compact />
            ))}
          </div>
        </div>
      </section>

      {/* Verified Partner Seller Stores Strip */}
      {approvedSellers.length > 0 && (
        <section className="bg-[#F4F6F9] border-y border-slate-200 py-10">
          <div className="max-w-7xl mx-auto px-4 lg:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-[20px] font-bold text-[#0B1F3A]">Marketplace Partner Sellers</h2>
              <p className="text-[13px] text-slate-600 mt-0.5">
                Browse individual storefronts from approved sellers on Shaheen Mobile Center.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {approvedSellers.map((seller) => (
                <button
                  key={seller.id}
                  type="button"
                  onClick={() => navigate({ path: '/store', sellerId: seller.id })}
                  className="bg-white border border-slate-200 hover:border-[#1D4ED8] rounded-xl px-4 py-2.5 inline-flex items-center gap-2.5 text-start transition-colors"
                >
                  <span className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                    <Store className="w-4 h-4" />
                  </span>
                  <span>
                    <span className="block text-[13px] font-semibold text-[#0B1F3A]">
                      {seller.shopName || seller.name}
                    </span>
                    <span className="block text-[11px] text-slate-500">{seller.city || 'Pakistan'} · Visit Store</span>
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => navigate({ path: '/seller' })}
                className="px-4 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#1D4ED8] text-white text-[13px] font-semibold transition-colors"
              >
                + Open Your Shop
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Product News */}
      <section className="max-w-7xl mx-auto px-4 lg:px-6 py-12 lg:py-14">
        <h2 className="font-display text-[24px] font-bold text-[#0B1F3A] mb-6">{t.newsTitle}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {state.news.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:shadow-md transition-shadow"
            >
              <div className="aspect-[16/10] bg-[#F4F6F9] overflow-hidden">
                <ResilientImage src={item.image} alt={item.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-5 flex flex-col flex-1">
                <p className="text-[12px] text-slate-500">
                  {item.category} · {formatShortDate(item.date)}
                </p>
                <h3 className="font-display text-[17px] font-semibold text-[#0B1F3A] mt-2 leading-snug">
                  {item.title}
                </h3>
                <p className="text-[13px] text-slate-600 mt-2 leading-relaxed line-clamp-2 flex-1">
                  {item.excerpt}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveNews(item)}
                  className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-[#1D4ED8] hover:underline self-start"
                >
                  <span>Read More</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Why Choose Shaheen Mobile Center */}
      <section className="bg-[#F4F6F9] border-y border-slate-200 py-12 lg:py-14">
        <div className="max-w-7xl mx-auto px-4 lg:px-6">
          <h2 className="font-display text-[24px] font-bold text-[#0B1F3A] mb-7">
            Why Choose Shaheen Mobile Center
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: ShieldCheck, title: 'Genuine & Quality Products', desc: 'Clear specifications, SKU tracking, and consistent quality grading across handsets and spare parts.' },
              { icon: Tag, title: 'Retail & Dealer Pricing', desc: 'Transparent PKR retail pricing with special wholesale tiers after dealer approval.' },
              { icon: Layers, title: 'Multi-Seller Marketplace', desc: 'Verified partner shops can list inventory and manage their own orders and payouts.' },
              { icon: Lock, title: 'Secure Order Processing', desc: 'Unique order numbers, clear checkout summaries, and payment status tracking.' },
              { icon: Headphones, title: 'Dedicated Support', desc: 'Direct enquiry routing for model compatibility, dealer onboarding, and order status.' },
              { icon: Truck, title: 'Nationwide Delivery', desc: 'Fast shipping across Pakistan with configurable shipping thresholds.' },
            ].map((item) => (
              <div key={item.title} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
                <span className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center">
                  <item.icon className="w-5 h-5" />
                </span>
                <h3 className="font-display text-[15px] font-semibold text-[#0B1F3A]">{item.title}</h3>
                <p className="text-[13px] text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Customer Reviews */}
      <section className="max-w-7xl mx-auto px-4 lg:px-6 py-12 lg:py-14">
        <h2 className="font-display text-[24px] font-bold text-[#0B1F3A]">{t.reviewsTitle}</h2>
        <p className="text-[13px] text-slate-500 mt-1 mb-7">
          Sample placeholder testimonials for demonstration — replace with verified reviews in Admin.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {state.reviews.slice(0, 3).map((rev) => (
            <article key={rev.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
              <div className="flex items-center gap-0.5 text-amber-500 mb-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="w-4 h-4" fill={i < rev.rating ? 'currentColor' : 'none'} />
                ))}
              </div>
              <p className="text-[14px] text-slate-700 leading-relaxed flex-1">&ldquo;{rev.comment}&rdquo;</p>
              <div className="mt-4 pt-3 border-t border-slate-100">
                <p className="text-[13px] font-semibold text-[#0B1F3A]">{rev.author}</p>
                <p className="text-[12px] text-slate-500">{rev.role} · {rev.city}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* WhatsApp Contact Section */}
      <section className="bg-[#0B1F3A] text-white border-t border-white/10 py-10">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-[12px] font-medium text-[#38BDF8]">Direct Support &amp; Bulk Orders</p>
            <h2 className="font-display text-[22px] font-bold">Need help checking model compatibility or wholesale stock?</h2>
            <p className="text-[13px] text-slate-300">
              {waLink
                ? 'Start a WhatsApp enquiry with our team right away.'
                : 'Configure your business WhatsApp number in Admin → Website Settings to enable instant WhatsApp enquiries.'}
            </p>
          </div>
          {waLink ? (
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 px-6 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-[14px] font-semibold inline-flex items-center gap-2 shrink-0 whitespace-nowrap"
            >
              <MessageCircle className="w-5 h-5" />
              <span>Chat on WhatsApp</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => navigate({ path: '/contact' })}
              className="h-11 px-6 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-[14px] font-semibold inline-flex items-center gap-2 shrink-0 whitespace-nowrap"
            >
              <MessageCircle className="w-5 h-5" />
              <span>Contact Support</span>
            </button>
          )}
        </div>
      </section>

      {/* Dealer & Seller Registration */}
      <section className="bg-[#050811] text-white py-14 lg:py-16" id="dealer-registration">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-[12px] font-medium text-[#38BDF8]">Partner Program</p>
            <h2 className="font-display text-[28px] lg:text-[32px] font-bold tracking-tight leading-tight">
              {partnerMode === 'seller' ? 'Open a Seller Account' : t.dealerTitle}
            </h2>
            <p className="text-[14px] text-slate-300 leading-relaxed">
              {partnerMode === 'seller'
                ? 'Register your mobile shop to publish smartphones, accessories, or spare parts directly on Shaheen Mobile Center and manage your own orders and withdrawals.'
                : 'Apply for a wholesale dealer account to unlock special dealer PKR prices, minimum order quantities, and bulk quotation requests.'}
            </p>
            <button
              type="button"
              onClick={() => navigate({ path: '/seller' })}
              className="mt-2 text-[13px] font-semibold text-[#38BDF8] hover:text-white underline underline-offset-4"
            >
              Already a seller? Open Seller Center →
            </button>
          </div>

          <form
            onSubmit={handleDealerSubmit}
            className="lg:col-span-7 bg-white text-[#0F172A] rounded-xl p-6 lg:p-8 shadow-xl space-y-4"
          >
            <div className="grid grid-cols-2 p-1 bg-[#F4F6F9] rounded-lg gap-1 border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setPartnerMode('dealer');
                  setDealerMsg(null);
                }}
                className={`h-9 rounded-md text-[13px] font-semibold transition-colors ${
                  partnerMode === 'dealer' ? 'bg-[#050811] text-white' : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                Dealer (Wholesale Buyer)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPartnerMode('seller');
                  setDealerMsg(null);
                }}
                className={`h-9 rounded-md text-[13px] font-semibold transition-colors ${
                  partnerMode === 'seller' ? 'bg-[#050811] text-white' : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                Seller (List Products)
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                required
                placeholder="Shop / Business Name *"
                value={dealerForm.businessName}
                onChange={(e) => setDealerForm({ ...dealerForm, businessName: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
              />
              <input
                required
                placeholder="Owner Full Name *"
                value={dealerForm.ownerName}
                onChange={(e) => setDealerForm({ ...dealerForm, ownerName: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
              />
              <input
                required
                type="tel"
                placeholder="Mobile Number *"
                value={dealerForm.phone}
                onChange={(e) => setDealerForm({ ...dealerForm, phone: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
              />
              <input
                type="tel"
                placeholder="WhatsApp Number"
                value={dealerForm.whatsapp}
                onChange={(e) => setDealerForm({ ...dealerForm, whatsapp: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
              />
              <select
                value={dealerForm.city}
                onChange={(e) => setDealerForm({ ...dealerForm, city: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px]"
              >
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={dealerForm.businessType}
                onChange={(e) => setDealerForm({ ...dealerForm, businessType: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px]"
              >
                <option>Retail Shop</option>
                <option>Wholesale Distributor</option>
                <option>Repair Workshop</option>
                <option>Online Reseller</option>
              </select>
            </div>
            <input
              required
              placeholder="Complete Shop Address *"
              value={dealerForm.address}
              onChange={(e) => setDealerForm({ ...dealerForm, address: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                required
                type="email"
                placeholder="Email Address *"
                value={dealerForm.email}
                onChange={(e) => setDealerForm({ ...dealerForm, email: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
              />
              <input
                required
                type="password"
                minLength={4}
                placeholder="Create Password *"
                value={dealerForm.password}
                onChange={(e) => setDealerForm({ ...dealerForm, password: e.target.value })}
                className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
              />
            </div>

            {dealerMsg && (
              <p
                className={`text-[13px] p-3 rounded-lg border ${
                  dealerMsg.type === 'error'
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                {dealerMsg.text}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#1D4ED8] hover:bg-[#0EA5E9] text-white text-[14px] font-semibold transition-colors"
            >
              {partnerMode === 'seller' ? 'Apply for Seller Account' : 'Apply for Dealer Account'}
            </button>
          </form>
        </div>
      </section>

      {/* Newsletter */}
      <section className="bg-[#F4F6F9] border-t border-slate-200 py-11">
        <div className="max-w-3xl mx-auto px-4 lg:px-6 text-center">
          <h2 className="font-display text-[22px] font-bold text-[#0B1F3A]">{t.newsletterTitle}</h2>
          <p className="text-[14px] text-slate-600 mt-1.5">
            Receive stock alerts on new arrivals, spare parts, and special discounts.
          </p>
          <form onSubmit={handleNewsletter} className="mt-5 flex flex-col sm:flex-row gap-2.5 max-w-lg mx-auto">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 h-11 px-4 rounded-lg border border-slate-300 bg-white text-[14px]"
            />
            <button
              type="submit"
              className="h-11 px-6 rounded-lg bg-[#050811] hover:bg-[#1D4ED8] text-white text-[14px] font-semibold whitespace-nowrap transition-colors"
            >
              Subscribe
            </button>
          </form>
          {newsletterStatus && (
            <p className={`mt-3 text-[13px] ${newsletterStatus.ok ? 'text-emerald-700' : 'text-red-600'}`}>
              {newsletterStatus.message}
            </p>
          )}
        </div>
      </section>

      {/* News modal */}
      {activeNews && (
        <div
          className="fixed inset-0 z-50 bg-[#050811]/65 flex items-center justify-center p-4"
          onClick={() => setActiveNews(null)}
        >
          <div className="bg-white rounded-xl max-w-xl w-full overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="relative aspect-[16/9] bg-[#F4F6F9]">
              <ResilientImage src={activeNews.image} alt={activeNews.title} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => setActiveNews(null)}
                aria-label="Close"
                className="absolute top-3 end-3 w-9 h-9 rounded-lg bg-white/95 text-[#0B1F3A] flex items-center justify-center shadow"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-[12px] text-slate-500">
                {activeNews.category} · {formatShortDate(activeNews.date)}
              </p>
              <h3 className="font-display text-[20px] font-bold text-[#0B1F3A] mt-2">{activeNews.title}</h3>
              <p className="text-[14px] text-slate-700 leading-relaxed mt-3">{activeNews.body}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
