import React from 'react';
import { Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';

export function WishlistView() {
  const { state, navigate } = useStore();
  const products = state.products.filter((p) => state.wishlist.includes(p.id));

  return (
    <div className="bg-[#F4F6F9] py-8 min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 lg:px-6">
        <h1 className="font-display text-[28px] font-bold text-[#0B1F3A] mb-6">
          Wishlist ({products.length})
        </h1>

        {products.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center max-w-lg mx-auto">
            <Heart className="w-9 h-9 text-slate-300 mx-auto mb-3" />
            <h2 className="font-display text-[18px] font-semibold text-[#0B1F3A]">No saved products yet</h2>
            <p className="text-[14px] text-slate-600 mt-1">
              Click the heart icon on any product to keep it saved for later comparison or ordering.
            </p>
            <button
              type="button"
              onClick={() => navigate({ path: '/shop' })}
              className="mt-5 h-10 px-6 rounded-lg bg-[#2563EB] text-white text-[13px] font-semibold"
            >
              Explore Catalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} compact />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
