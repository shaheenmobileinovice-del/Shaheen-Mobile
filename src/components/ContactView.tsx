import React, { useState } from 'react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProfileAvatar } from './Media';

const INFO_TABS = [
  { id: 'info', label: 'Contact Us' },
  { id: 'about', label: 'About Us' },
  { id: 'faqs', label: 'FAQs' },
  { id: 'shipping', label: 'Shipping Policy' },
  { id: 'returns', label: 'Return Policy' },
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms' },
];

export function ContactView() {
  const { state, route, submitContactMessage } = useStore();
  const [activeTab, setActiveTab] = useState(route.tab || 'info');
  const [form, setForm] = useState({ name: '', phone: '', email: '', subject: 'Product Enquiry', message: '' });
  const [sent, setSent] = useState(false);

  React.useEffect(() => {
    if (route.tab) setActiveTab(route.tab);
  }, [route.tab]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitContactMessage(form);
    setSent(true);
    setForm({ name: '', phone: '', email: '', subject: 'Product Enquiry', message: '' });
  };

  return (
    <div className="bg-[#F4F6F9] py-8 min-h-[70vh]">
      <div className="max-w-6xl mx-auto px-4 lg:px-6 space-y-6">
        <div>
          <h1 className="font-display text-[28px] font-bold text-[#0B1F3A]">Contact &amp; Information</h1>
          <p className="text-[14px] text-slate-600 mt-1">
            Shop details, FAQs, and store policies configurable inside Admin Settings.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
          {INFO_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                activeTab === t.id
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0B1F3A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === 'info' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-3.5">
                <ProfileAvatar size="md" alt={state.settings.storeName} />
                <div>
                  <h2 className="font-display text-[17px] font-semibold text-[#0B1F3A]">{state.settings.storeName}</h2>
                  <p className="text-[12px] text-slate-500">{state.settings.tagline}</p>
                  {state.settings.ownerName && (
                    <p className="text-[12px] font-medium text-[#1D4ED8] mt-0.5">
                      Owner: {state.settings.ownerName}
                    </p>
                  )}
                </div>
              </div>
              {state.settings.ownerBio && (
                <p className="text-[13px] text-slate-600 leading-relaxed">{state.settings.ownerBio}</p>
              )}
              <div className="space-y-3 text-[14px] text-slate-700 pt-1">
                <p className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 mt-1 text-[#2563EB] shrink-0" />
                  <span>{state.settings.phone}</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <MessageCircle className="w-4 h-4 mt-1 text-[#2563EB] shrink-0" />
                  <span>{state.settings.whatsapp || 'Not configured — update in Admin Settings'}</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 mt-1 text-[#2563EB] shrink-0" />
                  <span>{state.settings.email}</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 mt-1 text-[#2563EB] shrink-0" />
                  <span>{state.settings.address}</span>
                </p>
              </div>
              <p className="text-[12px] text-slate-500 pt-2 border-t border-slate-100">
                Edit these contact placeholders inside Admin → Website Settings before publishing your store.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-[17px] font-semibold text-[#0B1F3A]">Send a Message</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  type="text"
                  placeholder="Full Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                <input
                  required
                  type="tel"
                  placeholder="Phone / WhatsApp"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                <input
                  required
                  type="email"
                  placeholder="Email Address"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
                <select
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px]"
                >
                  <option>Product Enquiry</option>
                  <option>Wholesale / Dealer Account</option>
                  <option>Spare Parts Compatibility</option>
                  <option>Order Support</option>
                </select>
              </div>
              <textarea
                required
                rows={4}
                placeholder="Write your question or bulk requirement..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full p-3 rounded-lg border border-slate-300 text-[13px]"
              />
              {sent && (
                <p className="text-[13px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                  Your message has been saved for review inside the Admin Dashboard.
                </p>
              )}
              <button
                type="submit"
                className="h-11 px-6 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[14px] font-semibold"
              >
                Send Message
              </button>
            </form>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4 text-[14px] text-slate-700 leading-relaxed max-w-4xl">
            {activeTab === 'about' && (
              <>
                <h2 className="font-display text-[20px] font-bold text-[#0B1F3A]">About {state.settings.storeName}</h2>
                <p>
                  Shaheen Mobile serves everyday buyers, retail mobile shops, and repair workshops across Pakistan with smartphones, fast charging accessories, audio gadgets, and model-matched spare parts.
                </p>
                <p>
                  Our storefront combines direct retail checkout with an approval-based dealer wholesale tier and multi-line quotation workflow.
                </p>
              </>
            )}
            {activeTab === 'faqs' && (
              <>
                <h2 className="font-display text-[20px] font-bold text-[#0B1F3A]">Frequently Asked Questions</h2>
                <p><strong>How do I unlock wholesale pricing?</strong> Submit the Dealer Registration form on the homepage. Once an administrator approves your account, dealer PKR rates appear across the catalog.</p>
                <p><strong>Can I order spare parts by phone model?</strong> Yes. Use the Mobile Model Finder bar in the header to filter displays, batteries, flex cables, and accessories compatible with your device.</p>
                <p><strong>How does Cash on Delivery work?</strong> Choose COD at checkout to receive a unique order number and pay upon delivery.</p>
              </>
            )}
            {activeTab === 'shipping' && (
              <>
                <h2 className="font-display text-[20px] font-bold text-[#0B1F3A]">Shipping Policy</h2>
                <p>Standard shipping fee is PKR {state.settings.shippingFee.toLocaleString('en-PK')} nationwide, waived automatically on orders above PKR {state.settings.freeShippingThreshold.toLocaleString('en-PK')}.</p>
                <p>Customize shipping rates and thresholds anytime in Admin → Website Settings.</p>
              </>
            )}
            {activeTab === 'returns' && (
              <>
                <h2 className="font-display text-[20px] font-bold text-[#0B1F3A]">Return Policy</h2>
                <p>Inspect LCD displays, batteries, and flex connectors carefully before adhesive installation. Update your store&rsquo;s exact return window and warranty checklist before going live.</p>
              </>
            )}
            {activeTab === 'privacy' && (
              <>
                <h2 className="font-display text-[20px] font-bold text-[#0B1F3A]">Privacy Policy</h2>
                <p>When signed in with Google, your account profile, orders, quotations, and withdrawal records are saved in Firebase Firestore under owner-only and administrator-protected security rules. Guest browsing state such as cart and wishlist stays in your browser&rsquo;s localStorage.</p>
              </>
            )}
            {activeTab === 'terms' && (
              <>
                <h2 className="font-display text-[20px] font-bold text-[#0B1F3A]">Terms &amp; Conditions</h2>
                <p>All initial products, PKR figures, and reviews are sample demonstration entries intended for storefront setup. Replace them with real inventory and verified business policies before commercial use.</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
