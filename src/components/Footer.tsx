import React from 'react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from './Media';

export function Footer() {
  const { state, navigate } = useStore();
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#0B1F3A] text-slate-200 no-print">
      <div className="max-w-7xl mx-auto px-4 lg:px-6 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
        {/* Brand column */}
        <div className="lg:col-span-1 space-y-4">
          <button type="button" onClick={() => navigate({ path: '/' })} className="text-start">
            <BrandLogo inverted />
          </button>
          <p className="text-[13px] text-slate-300 leading-relaxed">
            Pakistan retail and wholesale mobile marketplace for smartphones, accessories, smart gadgets, and repair spare parts.
          </p>
          <div className="flex items-center gap-3 pt-1">
            {['Facebook', 'Instagram', 'YouTube', 'TikTok'].map((net) => (
              <button
                key={net}
                type="button"
                onClick={() => navigate({ path: '/contact', tab: 'info' })}
                className="text-[12px] text-slate-300 hover:text-white underline-offset-4 hover:underline transition-colors"
              >
                {net}
              </button>
            ))}
          </div>
        </div>

        {/* Company */}
        <div>
          <h4 className="font-display text-[14px] font-semibold text-white mb-4">Company</h4>
          <ul className="space-y-2.5 text-[13px] text-slate-300">
            <li>
              <button type="button" onClick={() => navigate({ path: '/contact', tab: 'about' })} className="hover:text-white transition-colors">
                About Shaheen Mobile
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ path: '/quotations' })} className="hover:text-white transition-colors">
                Wholesale &amp; Quotations
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ path: '/contact' })} className="hover:text-white transition-colors">
                Contact Us
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ path: '/seller' })} className="hover:text-white transition-colors">
                Seller Center (Sell With Us)
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ path: '/admin' })} className="hover:text-white transition-colors">
                Admin Dashboard
              </button>
            </li>
          </ul>
        </div>

        {/* Customer Service */}
        <div>
          <h4 className="font-display text-[14px] font-semibold text-white mb-4">Customer Service</h4>
          <ul className="space-y-2.5 text-[13px] text-slate-300">
            <li>
              <button type="button" onClick={() => navigate({ path: '/contact', tab: 'faqs' })} className="hover:text-white transition-colors">
                FAQs
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ path: '/contact', tab: 'shipping' })} className="hover:text-white transition-colors">
                Shipping Policy
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ path: '/contact', tab: 'returns' })} className="hover:text-white transition-colors">
                Return Policy
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ path: '/contact', tab: 'privacy' })} className="hover:text-white transition-colors">
                Privacy Policy
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ path: '/contact', tab: 'terms' })} className="hover:text-white transition-colors">
                Terms &amp; Conditions
              </button>
            </li>
          </ul>
        </div>

        {/* My Account */}
        <div>
          <h4 className="font-display text-[14px] font-semibold text-white mb-4">My Account</h4>
          <ul className="space-y-2.5 text-[13px] text-slate-300">
            <li>
              <button type="button" onClick={() => navigate({ path: '/account', tab: 'login' })} className="hover:text-white transition-colors">
                Login
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ path: '/account', tab: 'register' })} className="hover:text-white transition-colors">
                Register
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ path: '/orders' })} className="hover:text-white transition-colors">
                My Orders
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ path: '/wishlist' })} className="hover:text-white transition-colors">
                Wishlist
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate({ path: '/cart' })} className="hover:text-white transition-colors">
                Shopping Cart
              </button>
            </li>
          </ul>
        </div>

        {/* Contact */}
        <div>
          <h4 className="font-display text-[14px] font-semibold text-white mb-4">Contact</h4>
          <ul className="space-y-3 text-[13px] text-slate-300">
            <li className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 mt-0.5 shrink-0 text-[#93C5FD]" />
              <span>{state.settings.phone}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MessageCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#93C5FD]" />
              <span>{state.settings.whatsapp || 'WhatsApp not configured'}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 mt-0.5 shrink-0 text-[#93C5FD]" />
              <span className="break-all">{state.settings.email}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-[#93C5FD]" />
              <span>{state.settings.address}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-slate-400">
          <p>© {year} {state.settings.storeName}. All rights reserved.</p>
          <p>Connected to Firebase Firestore &amp; Google Sign-In. Admin can sync catalog anytime.</p>
        </div>
      </div>
    </footer>
  );
}
