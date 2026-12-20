import React, { useState } from 'react';
import {
  ChevronRight,
  FileText,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShoppingCart,
  Star,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppLink, calculateDiscountPercent, formatPKR } from '../lib/format';
import { ResilientImage } from './Media';
import { ProductCard } from './ProductCard';

export function ProductDetailView() {
  const {
    state,
    route,
    navigate,
    addToCart,
    toggleWishlist,
    getUnitPrice,
    addReview,
    submitQuotation,
    currentUser,
    notify,
  } = useStore();

  const product = state.products.find((p) => p.id === route.productId) || state.products[0];
  const [activeImage, setActiveImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [showWaNotice, setShowWaNotice] = useState(false);

  // Review form state
  const [revAuthor, setRevAuthor] = useState(currentUser?.name || '');
  const [revCity, setRevCity] = useState(currentUser?.city || 'Pakistan');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');

  React.useEffect(() => {
    setActiveImage(0);
    setQty(1);
    setShowWaNotice(false);
  }, [product?.id]);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h2 className="font-display text-[22px] font-bold text-[#0B1F3A]">Product Not Found</h2>
        <button
          type="button"
          onClick={() => navigate({ path: '/shop' })}
          className="mt-4 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-[13px] font-semibold"
        >
          Back to Catalog
        </button>
      </div>
    );
  }

  const { price, isDealer } = getUnitPrice(product);
  const discount = isDealer ? 0 : calculateDiscountPercent(product.retailPrice, product.previousPrice);
  const isWishlisted = state.wishlist.includes(product.id);
  const related = state.products
    .filter((p) => p.id !== product.id && (p.group === product.group || p.brand === product.brand))
    .slice(0, 4);
  const productReviews = state.reviews.filter((r) => r.productId === product.id);

  const waUrl = buildWhatsAppLink(
    state.settings.whatsapp,
    `Hello ${state.settings.storeName}, I am enquiring about:\nProduct: ${product.name}\nModel: ${product.model}\nSKU: ${product.sku}\nQuantity: ${qty}\nLink: ${window.location.href}`
  );

  const handleQuickQuote = () => {
    if (!currentUser) {
      notify('Please sign in or enter your details on the Quotations page.', 'info');
      navigate({ path: '/quotations' });
      return;
    }
    submitQuotation({
      customerName: currentUser.name,
      businessName: currentUser.businessName,
      email: currentUser.email,
      phone: currentUser.phone || 'Not provided',
      notes: `Quick RFQ from product page for ${product.name}`,
      items: [
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          model: product.model,
          quantity: Math.max(qty, product.wholesaleMinQty),
          requestedPrice: product.dealerPrice,
        },
      ],
    });
    navigate({ path: '/quotations' });
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revAuthor.trim() || !revComment.trim()) return;
    addReview({
      productId: product.id,
      author: revAuthor.trim(),
      role: currentUser?.role === 'dealer' ? 'Dealer Account' : 'Customer',
      city: revCity.trim() || 'Pakistan',
      rating: revRating,
      comment: revComment.trim(),
    });
    setRevComment('');
  };

  return (
    <div className="bg-white py-8">
      <div className="max-w-7xl mx-auto px-4 lg:px-6">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-1.5 text-[12px] text-slate-500 mb-6" aria-label="Breadcrumb">
          <button type="button" onClick={() => navigate({ path: '/' })} className="hover:text-[#0B1F3A]">
            Home
          </button>
          <ChevronRight className="w-3.5 h-3.5" />
          <button
            type="button"
            onClick={() => navigate({ path: '/shop', category: product.category })}
            className="hover:text-[#0B1F3A]"
          >
            {product.categoryLabel}
          </button>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-[#0B1F3A] font-medium truncate max-w-xs">{product.name}</span>
        </nav>

        {/* Main 2-col PDP */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Gallery */}
          <div className="lg:col-span-6 lg:sticky lg:top-32 space-y-3">
            <div className="aspect-[4/3] bg-[#F4F6F9] rounded-xl border border-slate-200 overflow-hidden">
              <ResilientImage
                src={product.images[activeImage] || product.images[0]}
                alt={product.name}
                loading="eager"
                fallbackLabel={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            {product.images.length > 1 && (
              <div className="flex items-center gap-3">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    className={`w-20 h-16 rounded-lg overflow-hidden border-2 transition-colors ${
                      activeImage === idx ? 'border-[#2563EB]' : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <ResilientImage src={img} alt={`${product.name} view ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Purchase Module */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <p className="text-[12px] font-medium text-slate-500">
                {product.categoryLabel} · {product.brand} · SKU <span className="font-mono">{product.sku}</span>
              </p>
              <h1 className="font-display text-[26px] lg:text-[32px] font-bold text-[#0B1F3A] mt-1.5 leading-tight">
                {product.name}
              </h1>
              <p className="text-[13px] text-slate-600 mt-1">
                Model: <span className="font-medium text-[#0B1F3A]">{product.model}</span>
                {product.compatibleModels.length > 1 && (
                  <> · Compatible with: {product.compatibleModels.join(', ')}</>
                )}
              </p>
              <p className="text-[12px] text-slate-500 mt-1">
                Sold by:{' '}
                {product.sellerId ? (
                  <button
                    type="button"
                    onClick={() => navigate({ path: '/store', sellerId: product.sellerId })}
                    className="font-semibold text-[#1D4ED8] hover:underline"
                  >
                    {product.sellerName || 'Partner Seller'}
                  </button>
                ) : (
                  <span className="font-medium text-[#0B1F3A]">{state.settings.storeName}</span>
                )}
              </p>
              {product.variations && product.variations.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px]">
                  <span className="text-slate-600 font-medium">Options:</span>
                  {product.variations.map((v) => (
                    <span
                      key={v}
                      className="px-2.5 py-1 rounded border border-slate-300 bg-[#F4F6F9] text-[#0B1F3A] font-medium"
                    >
                      {v}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Pricing block */}
            <div className="bg-[#F4F6F9] border border-slate-200 rounded-xl p-5">
              <div className="flex items-baseline gap-3 flex-wrap">
                <span className="font-mono text-[28px] font-bold text-[#0B1F3A] tabular-nums">
                  {formatPKR(price)}
                </span>
                {!isDealer && product.previousPrice && product.previousPrice > product.retailPrice && (
                  <>
                    <span className="font-mono text-[16px] text-slate-400 line-through tabular-nums">
                      {formatPKR(product.previousPrice)}
                    </span>
                    <span className="text-[13px] font-semibold text-[#2563EB]">
                      Save {discount}%
                    </span>
                  </>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
                <span className={product.stock > 0 ? 'text-emerald-700 font-medium' : 'text-red-600 font-medium'}>
                  {product.stock > 0 ? `In Stock (${product.stock} available)` : 'Out of Stock'}
                </span>
                <span className="text-slate-400">·</span>
                {isDealer ? (
                  <span className="text-[#2563EB] font-medium">
                    Approved Dealer Pricing Active (MOQ: {product.wholesaleMinQty})
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      navigate({ path: '/' });
                      window.setTimeout(() => {
                        document.getElementById('dealer-registration')?.scrollIntoView({ behavior: 'smooth' });
                      }, 80);
                    }}
                    className="text-slate-600 hover:text-[#2563EB] underline underline-offset-4"
                  >
                    Wholesale dealer prices hidden until account approval
                  </button>
                )}
              </div>
            </div>

            <p className="text-[14px] text-slate-700 leading-relaxed">{product.description}</p>

            {/* Controls */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden h-11">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-10 h-full flex items-center justify-center text-slate-700 hover:bg-[#F4F6F9]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center font-mono text-[14px] tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    className="w-10 h-full flex items-center justify-center text-slate-700 hover:bg-[#F4F6F9]"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => addToCart(product.id, qty)}
                  className="flex-1 min-w-[160px] h-11 px-6 rounded-lg bg-[#0B1F3A] hover:bg-[#112B50] disabled:bg-slate-200 disabled:text-slate-500 text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Add to Cart</span>
                </button>

                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => {
                    addToCart(product.id, qty);
                    navigate({ path: '/checkout' });
                  }}
                  className="h-11 px-6 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-200 disabled:text-slate-500 text-white text-[14px] font-semibold transition-colors whitespace-nowrap"
                >
                  Buy Now
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className={`h-10 px-4 rounded-lg border text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                    isWishlisted
                      ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]'
                      : 'border-slate-300 text-slate-700 hover:border-[#0B1F3A]'
                  }`}
                >
                  <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} />
                  <span>{isWishlisted ? 'Saved to Wishlist' : 'Add to Wishlist'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleQuickQuote}
                  className="h-10 px-4 rounded-lg border border-slate-300 text-slate-700 hover:border-[#0B1F3A] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  <span>Request Quotation</span>
                </button>

                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 px-4 rounded-lg border border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp Enquiry</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowWaNotice((v) => !v)}
                    className="h-10 px-4 rounded-lg border border-emerald-600/60 text-emerald-700 hover:bg-emerald-50 text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp Enquiry</span>
                  </button>
                )}
              </div>

              {showWaNotice && !waUrl && (
                <p className="text-[12px] text-slate-600 bg-[#F4F6F9] border border-slate-200 rounded-lg p-3">
                  Configure your business WhatsApp number in Admin → Website Settings to generate live product enquiry links.
                </p>
              )}
            </div>

            {/* Technical Specs */}
            <div className="pt-4 border-t border-slate-200">
              <h2 className="font-display text-[17px] font-semibold text-[#0B1F3A] mb-3">
                Technical Specifications
              </h2>
              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
                {product.specs.map((s) => (
                  <div key={s.label} className="grid grid-cols-3 text-[13px]">
                    <span className="col-span-1 bg-[#F4F6F9] px-4 py-2.5 font-medium text-slate-700">
                      {s.label}
                    </span>
                    <span className="col-span-2 px-4 py-2.5 text-[#0F172A]">{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <section className="mt-14 pt-10 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-[20px] font-bold text-[#0B1F3A]">
              Customer Reviews ({productReviews.length})
            </h2>
            {productReviews.length === 0 ? (
              <p className="text-[14px] text-slate-600">
                No reviews for this product yet. Share feedback using the form.
              </p>
            ) : (
              <div className="space-y-3">
                {productReviews.map((rev) => (
                  <div key={rev.id} className="border border-slate-200 rounded-xl p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[#0B1F3A]">
                        {rev.author} · {rev.city}
                      </span>
                      <div className="flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5" fill={i < rev.rating ? 'currentColor' : 'none'} />
                        ))}
                      </div>
                    </div>
                    <p className="text-[13px] text-slate-700 mt-2">{rev.comment}</p>
                    <p className="text-[11px] text-slate-400 mt-1.5">{rev.date}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleReviewSubmit} className="lg:col-span-5 bg-[#F4F6F9] border border-slate-200 rounded-xl p-5 space-y-3 h-fit">
            <h3 className="font-display text-[16px] font-semibold text-[#0B1F3A]">Write a Review</h3>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Your name"
                value={revAuthor}
                onChange={(e) => setRevAuthor(e.target.value)}
                className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px]"
              />
              <input
                type="text"
                placeholder="City"
                value={revCity}
                onChange={(e) => setRevCity(e.target.value)}
                className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px]"
              />
            </div>
            <select
              value={revRating}
              onChange={(e) => setRevRating(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px]"
            >
              <option value={5}>5 Stars — Excellent</option>
              <option value={4}>4 Stars — Good</option>
              <option value={3}>3 Stars — Average</option>
              <option value={2}>2 Stars — Below Average</option>
              <option value={1}>1 Star — Poor</option>
            </select>
            <textarea
              required
              rows={3}
              placeholder="Share your experience with this product..."
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              className="w-full p-3 rounded-lg border border-slate-300 bg-white text-[13px]"
            />
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-[#0B1F3A] hover:bg-[#2563EB] text-white text-[13px] font-semibold transition-colors"
            >
              Submit Review
            </button>
          </form>
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-14 pt-10 border-t border-slate-200">
            <h2 className="font-display text-[22px] font-bold text-[#0B1F3A] mb-6">Related Products</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} compact />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
