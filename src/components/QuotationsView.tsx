import React, { useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR, formatShortDate } from '../lib/format';
import type { QuotationItem } from '../types';

export function QuotationsView() {
  const { state, currentUser, submitQuotation, respondToQuotation, isApprovedDealer } = useStore();

  const [selectedProdId, setSelectedProdId] = useState(state.products[0]?.id || '');
  const [selectedQty, setSelectedQty] = useState(10);
  const [draftItems, setDraftItems] = useState<QuotationItem[]>([]);
  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [businessName, setBusinessName] = useState(currentUser?.businessName || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const addDraftItem = () => {
    const prod = state.products.find((p) => p.id === selectedProdId);
    if (!prod) return;
    setDraftItems((prev) => {
      const existing = prev.find((i) => i.productId === prod.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === prod.id ? { ...i, quantity: i.quantity + Math.max(1, selectedQty) } : i
        );
      }
      return [
        ...prev,
        {
          productId: prod.id,
          sku: prod.sku,
          name: prod.name,
          model: prod.model,
          quantity: Math.max(1, selectedQty),
          requestedPrice: isApprovedDealer ? prod.dealerPrice : prod.retailPrice,
        },
      ];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftItems.length === 0) {
      setError('Add at least one product to your quotation request.');
      return;
    }
    if (!customerName.trim() || !email.trim() || !phone.trim()) {
      setError('Please enter your name, email, and phone number.');
      return;
    }
    setError('');
    submitQuotation({ customerName, businessName, email, phone, notes, items: draftItems });
    setDraftItems([]);
    setNotes('');
  };

  return (
    <div className="bg-[#F4F6F9] py-8 min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 lg:px-6 space-y-8">
        <div>
          <h1 className="font-display text-[28px] font-bold text-[#0B1F3A]">Bulk Quotations (RFQ)</h1>
          <p className="text-[14px] text-slate-600 mt-1">
            Request custom wholesale pricing on multiple smartphones, accessories, or spare parts.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Request Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="font-display text-[17px] font-semibold text-[#0B1F3A]">Create Quotation Request</h2>

            {/* Line item picker */}
            <div className="bg-[#F4F6F9] border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <select
                  value={selectedProdId}
                  onChange={(e) => setSelectedProdId(e.target.value)}
                  className="sm:col-span-7 h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px]"
                >
                  {state.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={selectedQty}
                  onChange={(e) => setSelectedQty(Math.max(1, Number(e.target.value)))}
                  aria-label="Quantity"
                  className="sm:col-span-2 h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px] font-mono tabular-nums"
                />
                <button
                  type="button"
                  onClick={addDraftItem}
                  className="sm:col-span-3 h-10 rounded-lg bg-[#0B1F3A] hover:bg-[#112B50] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </div>

              {draftItems.length > 0 && (
                <div className="divide-y divide-slate-200 bg-white rounded-lg border border-slate-200">
                  {draftItems.map((i) => (
                    <div key={i.productId} className="px-3 py-2 flex items-center justify-between gap-2 text-[13px]">
                      <div className="min-w-0">
                        <p className="font-medium text-[#0B1F3A] truncate">{i.name}</p>
                        <p className="text-[11px] text-slate-500">Qty: {i.quantity} · SKU {i.sku}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDraftItems((prev) => prev.filter((x) => x.productId !== i.productId))}
                        className="text-slate-400 hover:text-red-600 p-1"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Business Name</label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Email *</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Phone / WhatsApp *</label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Notes / Target Delivery</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Mention color breakdown, warranty requirements, or city..."
                className="w-full p-3 rounded-lg border border-slate-300 text-[13px]"
              />
            </div>

            {error && <p className="text-[13px] text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}

            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[14px] font-semibold transition-colors"
            >
              Submit Quotation Request
            </button>
          </form>

          {/* Quotation History */}
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-display text-[17px] font-semibold text-[#0B1F3A]">
              Submitted Quotations ({state.quotations.length})
            </h2>

            {state.quotations.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-[14px] text-slate-600">
                No quotations submitted yet.
              </div>
            ) : (
              state.quotations.map((q) => (
                <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[14px] font-semibold text-[#0B1F3A]">{q.quoteNumber}</p>
                      <p className="text-[12px] text-slate-500">
                        {q.customerName}
                        {q.businessName ? ` · ${q.businessName}` : ''} · {formatShortDate(q.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`text-[12px] font-semibold ${
                        q.status === 'Accepted'
                          ? 'text-emerald-700'
                          : q.status === 'Rejected'
                          ? 'text-red-600'
                          : q.status === 'Quoted'
                          ? 'text-[#2563EB]'
                          : 'text-amber-700'
                      }`}
                    >
                      {q.status}
                    </span>
                  </div>

                  <div className="border-t border-slate-100 pt-2.5 space-y-1.5 text-[13px]">
                    {q.items.map((item) => (
                      <div key={item.productId} className="flex justify-between gap-2">
                        <span className="text-slate-700 truncate">
                          {item.name} × {item.quantity}
                        </span>
                        <span className="font-mono tabular-nums text-[#0B1F3A] shrink-0">
                          {item.quotedPrice
                            ? `${formatPKR(item.quotedPrice)} ea`
                            : 'Awaiting price'}
                        </span>
                      </div>
                    ))}
                  </div>

                  {q.totalQuoted !== undefined && (
                    <div className="border-t border-slate-100 pt-2.5 flex justify-between text-[14px] font-semibold text-[#0B1F3A]">
                      <span>Quoted Total</span>
                      <span className="font-mono tabular-nums">{formatPKR(q.totalQuoted)}</span>
                    </div>
                  )}

                  {q.adminNote && (
                    <p className="text-[12px] text-slate-600 bg-[#F4F6F9] rounded-lg p-2.5">
                      Admin Note: {q.adminNote}
                    </p>
                  )}

                  {q.status === 'Quoted' && (
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => respondToQuotation(q.id, 'Accepted')}
                        className="flex-1 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1"
                      >
                        <Check className="w-4 h-4" />
                        <span>Accept Quote</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => respondToQuotation(q.id, 'Rejected')}
                        className="flex-1 h-9 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 text-[13px] font-semibold inline-flex items-center justify-center gap-1"
                      >
                        <X className="w-4 h-4" />
                        <span>Reject</span>
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
