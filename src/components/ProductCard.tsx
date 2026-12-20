import React, { useState } from 'react';
import { Heart, Minus, Plus, ShoppingCart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { calculateDiscountPercent, formatPKR } from '../lib/format';
import { TRANSLATIONS } from '../lib/i18n';
import type { Product } from '../types';
import { ResilientImage } from './Media';

export function ProductCard({ product, compact = false }: { product: Product; compact?: boolean }) {
  const { state, navigate, addToCart, toggleWishlist, getUnitPrice } = useStore();
  const t = TRANSLATIONS[state.language];
  const [qty, setQty] = useState(1);

  const isWishlisted = state.wishlist.includes(product.id);
  const { price, isDealer } = getUnitPrice(product);
  const discount = isDealer ? 0 : calculateDiscountPercent(product.retailPrice, product.previousPrice);
  const stockLabel =
    product.stock <= 0 ? t.outOfStock : product.stock <= 6 ? t.lowStock : t.inStock;

  return (
    <article className="group bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden hover:border-slate-300 hover:shadow-md transition-all duration-200">
      {/* Image */}
      <div className="relative bg-[#F4F6F9] aspect-[4/3] overflow-hidden">
        <button
          type="button"
          onClick={() => navigate({ path: '/product', productId: product.id })}
          className="w-full h-full block focus-visible:outline-none"
          aria-label={`View ${product.name}`}
        >
          <ResilientImage
            src={product.images[0]}
            alt={product.name}
            fallbackLabel={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        {/* Subtle single text discount indicator */}
        {discount > 0 && (
          <span className="absolute top-3 start-3 bg-[#0B1F3A] text-white text-[11px] font-mono font-medium px-2 py-0.5 rounded tabular-nums">
            -{discount}%
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-3 end-3 w-8 h-8 rounded-lg flex items-center justify-center border transition-colors ${
            isWishlisted
              ? 'bg-[#2563EB] border-[#2563EB] text-white'
              : 'bg-white/95 border-slate-200 text-slate-600 hover:text-[#2563EB]'
          }`}
        >
          <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Body */}
      <div className="p-4 flex flex-col flex-1">
        <p className="text-[11px] font-medium text-slate-500 truncate">
          {product.categoryLabel} · {product.brand}
        </p>

        <button
          type="button"
          onClick={() => navigate({ path: '/product', productId: product.id })}
          className="text-start mt-1 group/title"
        >
          <h3 className="font-display text-[15px] font-semibold text-[#0B1F3A] leading-snug line-clamp-2 group-hover/title:text-[#2563EB] transition-colors">
            {product.name}
          </h3>
        </button>

        <p className="text-[12px] text-slate-500 mt-1 truncate">
          Model: {product.model}
        </p>
        {product.sellerId && product.sellerName && (
          <button
            type="button"
            onClick={() => navigate({ path: '/store', sellerId: product.sellerId })}
            className="text-start text-[11px] text-[#1D4ED8] hover:underline truncate mt-0.5"
          >
            Seller: {product.sellerName}
          </button>
        )}

        <div className="mt-3 pt-3 border-t border-slate-100 flex items-baseline justify-between gap-2">
          <div>
            <p className="font-mono text-[15px] font-semibold text-[#0B1F3A] tabular-nums">
              {formatPKR(price)}
            </p>
            {!isDealer && product.previousPrice && product.previousPrice > product.retailPrice && (
              <p className="font-mono text-[12px] text-slate-400 line-through tabular-nums">
                {formatPKR(product.previousPrice)}
              </p>
            )}
            {isDealer ? (
              <p className="text-[11px] font-medium text-[#1D4ED8]">
                {t.dealerPriceLabel} · MOQ {product.wholesaleMinQty}
              </p>
            ) : (
              <button
                type="button"
                onClick={() => navigate({ path: '/account', tab: 'login' })}
                className="text-[10.5px] text-slate-500 hover:text-[#1D4ED8] underline underline-offset-2 mt-0.5 block"
              >
                Login to view dealer price
              </button>
            )}
          </div>
          <span
            className={`text-[11px] font-medium whitespace-nowrap ${
              product.stock <= 0
                ? 'text-red-600'
                : product.stock <= 6
                ? 'text-amber-700'
                : 'text-emerald-700'
            }`}
          >
            {stockLabel}
          </span>
        </div>

        {/* Actions */}
        <div className={`mt-3 flex items-center gap-2 ${compact ? '' : 'pt-1'}`}>
          {!compact && (
            <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-7 h-9 flex items-center justify-center text-slate-600 hover:bg-[#F4F6F9]"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-7 text-center text-[13px] font-mono tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                className="w-7 h-9 flex items-center justify-center text-slate-600 hover:bg-[#F4F6F9]"
                aria-label="Increase quantity"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => {
              addToCart(product.id, qty);
              setQty(1);
            }}
            className="flex-1 h-9 rounded-lg bg-[#0B1F3A] hover:bg-[#2563EB] disabled:bg-slate-200 disabled:text-slate-500 text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap px-3"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>{t.addToCart}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
