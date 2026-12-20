import React, { useState } from 'react';
import { MapPin, MessageCircle, Star, Store } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppLink } from '../lib/format';
import { ProductCard } from './ProductCard';

export function SellerStoreView() {
  const { state, route, navigate, submitContactMessage } = useStore();
  const seller = state.users.find((u) => u.id === route.sellerId && u.role === 'seller');
  const [contactOpen, setContactOpen] = useState(false);
  const [msg, setMsg] = useState({ name: '', phone: '', email: '', message: '' });

  if (!seller) {
    return (
      <div className="bg-[#F4F6F9] py-20 px-4 text-center min-h-[65vh]">
        <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-10 space-y-4">
          <Store className="w-10 h-10 text-slate-300 mx-auto" />
          <h1 className="font-display text-[20px] font-bold text-[#0B1F3A]">Seller Store Not Found</h1>
          <button
            type="button"
            onClick={() => navigate({ path: '/shop' })}
            className="h-10 px-6 rounded-lg bg-[#1D4ED8] text-white text-[13px] font-semibold"
          >
            Browse All Products
          </button>
        </div>
      </div>
    );
  }

  const sellerProducts = state.products.filter((p) => p.sellerId === seller.id);
  const avgRating = sellerProducts.length
    ? (sellerProducts.reduce((s, p) => s + p.rating, 0) / sellerProducts.length).toFixed(1)
    : '5.0';
  const waLink = buildWhatsAppLink(
    seller.whatsapp || seller.phone,
    `Hello ${seller.shopName || seller.name}, I found your shop on Shaheen Mobile Center.`
  );

  return (
    <div className="bg-[#F4F6F9] py-8 min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 lg:px-6 space-y-6">
        {/* Store Banner */}
        <div className="bg-[#050811] text-white rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
              <Store className="w-7 h-7" />
            </div>
            <div>
              <p className="text-[12px] text-[#38BDF8] font-medium">
                {seller.sellerStatus === 'approved' ? 'Verified Partner Seller' : 'Seller Account'}
              </p>
              <h1 className="font-display text-[26px] font-bold leading-tight mt-0.5">
                {seller.shopName || seller.name}
              </h1>
              <p className="text-[13px] text-slate-300 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {seller.city || 'Pakistan'}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-amber-400">
                  <Star className="w-3.5 h-3.5" fill="currentColor" />
                  {avgRating} Store Rating
                </span>
                <span>·</span>
                <span>{sellerProducts.length} Listings</span>
              </p>
              {seller.businessDetails && (
                <p className="text-[13px] text-slate-300 mt-2 max-w-2xl">{seller.businessDetails}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            {waLink && (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-4 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-[13px] font-semibold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Seller</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => setContactOpen((v) => !v)}
              className="h-10 px-4 rounded-lg border border-slate-400/50 hover:bg-white/10 text-white text-[13px] font-semibold"
            >
              Contact Seller
            </button>
          </div>
        </div>

        {/* Contact Seller inline form */}
        {contactOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitContactMessage({
                name: msg.name,
                phone: msg.phone,
                email: msg.email,
                subject: `Seller Inquiry: ${seller.shopName || seller.name}`,
                message: msg.message,
              });
              setMsg({ name: '', phone: '', email: '', message: '' });
              setContactOpen(false);
            }}
            className="bg-white border border-slate-200 rounded-xl p-6 max-w-2xl space-y-3"
          >
            <h2 className="font-display text-[16px] font-semibold text-[#0B1F3A]">
              Message {seller.shopName || seller.name}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required placeholder="Your Name" value={msg.name} onChange={(e) => setMsg({ ...msg, name: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]" />
              <input required placeholder="Phone / WhatsApp" value={msg.phone} onChange={(e) => setMsg({ ...msg, phone: e.target.value })} className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]" />
            </div>
            <input required type="email" placeholder="Email" value={msg.email} onChange={(e) => setMsg({ ...msg, email: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]" />
            <textarea required rows={3} placeholder="Ask about availability, bulk rates, or warranty..." value={msg.message} onChange={(e) => setMsg({ ...msg, message: e.target.value })} className="w-full p-3 rounded-lg border border-slate-300 text-[13px]" />
            <button type="submit" className="h-10 px-5 rounded-lg bg-[#1D4ED8] text-white text-[13px] font-semibold">
              Send Message
            </button>
          </form>
        )}

        {/* Seller products */}
        <div>
          <h2 className="font-display text-[20px] font-bold text-[#0B1F3A] mb-4">
            Products by {seller.shopName || seller.name}
          </h2>
          {sellerProducts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-[14px] text-slate-600">
              This seller has not listed products yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {sellerProducts.map((p) => (
                <ProductCard key={p.id} product={p} compact />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
