import React, { useState } from 'react';
import { CheckCircle2, Printer } from 'lucide-react';
import { PAKISTAN_CITIES } from '../data/seed';
import { useStore } from '../context/StoreContext';
import { formatPKR, formatShortDate } from '../lib/format';
import { InvoiceModal } from './InvoiceModal';
import type { Order } from '../types';

export function CheckoutView() {
  const { state, currentUser, navigate, placeOrder, getUnitPrice } = useStore();

  const [form, setForm] = useState({
    customerName: currentUser?.name || '',
    phone: currentUser?.phone || '',
    whatsapp: currentUser?.whatsapp || '',
    email: currentUser?.email || '',
    city: currentUser?.city || 'Lahore',
    address: currentUser?.address || '',
    notes: '',
    paymentMethod: 'COD' as 'COD' | 'Bank Transfer',
  });
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [showInvoice, setShowInvoice] = useState(false);
  const [error, setError] = useState('');

  const items = state.cart
    .map((c) => {
      const p = state.products.find((prod) => prod.id === c.productId);
      if (!p) return null;
      const { price, isDealer } = getUnitPrice(p);
      return { product: p, qty: c.quantity, unitPrice: price, isDealer, lineTotal: price * c.quantity };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const shipping = subtotal >= state.settings.freeShippingThreshold ? 0 : state.settings.shippingFee;
  const total = subtotal + shipping;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim() || !form.phone.trim() || !form.address.trim()) {
      setError('Please complete name, phone number, and delivery address.');
      return;
    }
    setError('');
    const order = placeOrder(form);
    if (order) setConfirmedOrder(order);
  };

  if (confirmedOrder) {
    return (
      <div className="bg-[#F4F6F9] py-12 px-4">
        <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-8 space-y-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
            <div>
              <h1 className="font-display text-[24px] font-bold text-[#0B1F3A]">Order Confirmed</h1>
              <p className="text-[14px] text-slate-600 mt-1">
                Order <strong className="font-mono text-[#0B1F3A]">{confirmedOrder.orderNumber}</strong> ·{' '}
                {formatShortDate(confirmedOrder.createdAt)} · Status: {confirmedOrder.status}
              </p>
            </div>
          </div>

          <div className="border-t border-b border-slate-200 py-4 space-y-2 text-[13px]">
            <p><span className="text-slate-500">Customer:</span> <strong>{confirmedOrder.customerName}</strong> ({confirmedOrder.phone})</p>
            <p><span className="text-slate-500">Delivery:</span> {confirmedOrder.address}, {confirmedOrder.city}</p>
            <p><span className="text-slate-500">Payment Method:</span> {confirmedOrder.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Bank Transfer'}</p>
          </div>

          <div className="space-y-2">
            {confirmedOrder.items.map((item) => (
              <div key={item.productId} className="flex justify-between text-[13px]">
                <span className="text-slate-700">
                  {item.name} × {item.quantity}
                </span>
                <span className="font-mono tabular-nums text-[#0B1F3A]">
                  {formatPKR(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
            <div className="border-t border-slate-200 pt-3 flex justify-between font-bold text-[15px] text-[#0B1F3A]">
              <span>Total Payable</span>
              <span className="font-mono tabular-nums">{formatPKR(confirmedOrder.total)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 no-print">
            <button
              type="button"
              onClick={() => setShowInvoice(true)}
              className="h-10 px-4 rounded-lg border border-slate-300 text-[#0B1F3A] hover:border-[#0B1F3A] text-[13px] font-medium inline-flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>View / Print Invoice</span>
            </button>
            <button
              type="button"
              onClick={() => navigate({ path: '/orders' })}
              className="h-10 px-5 rounded-lg bg-[#0B1F3A] text-white text-[13px] font-semibold"
            >
              Track Orders
            </button>
            <button
              type="button"
              onClick={() => navigate({ path: '/shop' })}
              className="h-10 px-5 rounded-lg bg-[#2563EB] text-white text-[13px] font-semibold"
            >
              Continue Shopping
            </button>
          </div>
        </div>
        {showInvoice && (
          <InvoiceModal order={confirmedOrder} onClose={() => setShowInvoice(false)} />
        )}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-[#F4F6F9] py-20 px-4 text-center">
        <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-10">
          <h1 className="font-display text-[20px] font-bold text-[#0B1F3A]">No items to checkout</h1>
          <button
            type="button"
            onClick={() => navigate({ path: '/shop' })}
            className="mt-5 h-10 px-6 rounded-lg bg-[#2563EB] text-white text-[13px] font-semibold"
          >
            Browse Products
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F4F6F9] py-8 min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 lg:px-6">
        <h1 className="font-display text-[28px] font-bold text-[#0B1F3A] mb-6">Checkout</h1>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Customer Details */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="font-display text-[17px] font-semibold text-[#0B1F3A]">Delivery Information</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  required
                  type="text"
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Phone Number *</label>
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="03XX-XXXXXXX"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">WhatsApp Number</label>
                <input
                  type="tel"
                  value={form.whatsapp}
                  onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                  placeholder="03XX-XXXXXXX"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">City *</label>
              <select
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-[13px] focus:border-[#2563EB] focus:outline-none"
              >
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Complete Delivery Address *</label>
              <textarea
                required
                rows={2}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="House/shop #, street, block, landmark"
                className="w-full p-3 rounded-lg border border-slate-300 text-[13px] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-slate-700 mb-1">Order Notes (Optional)</label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Color preference, delivery timing, wholesale carton request..."
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-[13px] focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-3">
              <h2 className="font-display text-[17px] font-semibold text-[#0B1F3A]">Payment Method</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(['COD', 'Bank Transfer'] as const).map((m) => (
                  <label
                    key={m}
                    className={`border rounded-lg p-3.5 cursor-pointer flex items-start gap-2.5 text-[13px] transition-colors ${
                      form.paymentMethod === m
                        ? 'border-[#2563EB] bg-[#EFF6FF]'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={form.paymentMethod === m}
                      onChange={() => setForm({ ...form, paymentMethod: m })}
                      className="mt-0.5 accent-[#2563EB]"
                    />
                    <span>
                      <strong className="block text-[#0B1F3A]">
                        {m === 'COD' ? 'Cash on Delivery' : 'Bank Transfer'}
                      </strong>
                      <span className="text-[12px] text-slate-600">
                        {m === 'COD' ? 'Pay when parcel arrives' : 'Configured transfer instructions'}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              {form.paymentMethod === 'Bank Transfer' && (
                <p className="text-[12px] text-slate-600 bg-[#F4F6F9] border border-slate-200 rounded-lg p-3">
                  {state.settings.bankDetails}
                </p>
              )}
            </div>

            {error && (
              <p className="text-[13px] text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>
            )}
          </div>

          {/* Summary */}
          <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-[17px] font-bold text-[#0B1F3A]">Order Summary</h2>
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {items.map((i) => (
                <div key={i.product.id} className="py-2.5 flex justify-between gap-3 text-[13px]">
                  <span className="text-slate-700 truncate">
                    {i.product.name} × {i.qty}
                  </span>
                  <span className="font-mono tabular-nums text-[#0B1F3A] shrink-0">
                    {formatPKR(i.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-slate-200 pt-3 space-y-2 text-[14px]">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatPKR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="font-mono tabular-nums">{shipping === 0 ? 'Free' : formatPKR(shipping)}</span>
              </div>
              <div className="flex justify-between font-bold text-[16px] text-[#0B1F3A] pt-2 border-t border-slate-200">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums">{formatPKR(total)}</span>
              </div>
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[14px] font-semibold transition-colors"
            >
              Confirm Order
            </button>
          </aside>
        </form>
      </div>
    </div>
  );
}
