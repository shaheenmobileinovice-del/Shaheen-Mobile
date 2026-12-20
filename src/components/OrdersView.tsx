import React, { useState } from 'react';
import { Printer, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR, formatShortDate } from '../lib/format';
import { InvoiceModal } from './InvoiceModal';
import type { Order, OrderStatus } from '../types';

const STATUS_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Dispatched',
  'Shipped',
  'Delivered',
];

export function OrdersView() {
  const { state, currentUser } = useStore();
  const [lookup, setLookup] = useState('');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  const visibleOrders = state.orders.filter((o) => {
    if (lookup.trim()) {
      const q = lookup.trim().toLowerCase();
      return o.orderNumber.toLowerCase().includes(q) || o.phone.toLowerCase().includes(q);
    }
    if (!currentUser || currentUser.role === 'admin') return true;
    return o.userId === currentUser.id || o.email.toLowerCase() === currentUser.email.toLowerCase();
  });

  return (
    <div className="bg-[#F4F6F9] py-8 min-h-[70vh]">
      <div className="max-w-5xl mx-auto px-4 lg:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[28px] font-bold text-[#0B1F3A]">Orders &amp; Tracking</h1>
            <p className="text-[13px] text-slate-600 mt-1">
              Search by order number (e.g. SM-2026-1042) to track shipment progress.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={lookup}
              onChange={(e) => setLookup(e.target.value)}
              placeholder="Order # or phone..."
              className="w-full h-10 ps-9 pe-3 rounded-lg border border-slate-300 bg-white text-[13px] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
        </div>

        {visibleOrders.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-[14px] text-slate-600">
            No matching orders found.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleOrders.map((o) => {
              const stepIdx = STATUS_STEPS.indexOf(o.status);
              return (
                <div key={o.id} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[15px] font-bold text-[#0B1F3A]">{o.orderNumber}</p>
                      <p className="text-[12px] text-slate-500 mt-0.5">
                        {o.customerName} · {o.city} · {formatShortDate(o.createdAt)} · {o.paymentMethod}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-[12px] font-semibold ${
                          o.status === 'Cancelled'
                            ? 'text-red-600'
                            : o.status === 'Delivered'
                            ? 'text-emerald-700'
                            : 'text-[#2563EB]'
                        }`}
                      >
                        {o.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(o)}
                        className="h-8 px-3 rounded-lg border border-slate-200 text-[12px] text-slate-700 hover:border-[#0B1F3A] inline-flex items-center gap-1 no-print"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Invoice</span>
                      </button>
                    </div>
                  </div>

                  {/* Stepper */}
                  {o.status !== 'Cancelled' && (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
                      {STATUS_STEPS.map((st, idx) => (
                        <div key={st} className="text-center">
                          <div
                            className={`h-1.5 rounded-full mb-1.5 ${
                              idx <= stepIdx ? 'bg-[#2563EB]' : 'bg-slate-200'
                            }`}
                          />
                          <span
                            className={`text-[11px] ${
                              idx <= stepIdx ? 'text-[#0B1F3A] font-semibold' : 'text-slate-400'
                            }`}
                          >
                            {st}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="border-t border-slate-100 pt-3 divide-y divide-slate-100 text-[13px]">
                    {o.items.map((item) => (
                      <div key={item.productId} className="py-1.5 flex justify-between gap-2">
                        <span className="text-slate-700">
                          {item.name} × {item.quantity}
                        </span>
                        <span className="font-mono tabular-nums text-[#0B1F3A]">
                          {formatPKR(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between font-bold text-[15px] text-[#0B1F3A] pt-2 border-t border-slate-200">
                    <span>Total Payable</span>
                    <span className="font-mono tabular-nums">{formatPKR(o.total)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {invoiceOrder && (
        <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      )}
    </div>
  );
}
