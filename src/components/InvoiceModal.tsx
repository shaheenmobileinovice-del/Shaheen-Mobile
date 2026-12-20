import React, { useEffect } from 'react';
import { Download, MessageCircle, Printer, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppLink, formatPKR, formatShortDate } from '../lib/format';
import { BrandLogo } from './Media';
import type { Order } from '../types';

function escapeHtml(raw: string | number | undefined): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface InvoiceModalProps {
  order: Order;
  onClose: () => void;
}

export function InvoiceModal({ order, onClose }: InvoiceModalProps) {
  const { state, notify } = useStore();
  const { settings } = state;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.classList.add('invoice-modal-open');
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.classList.remove('invoice-modal-open');
    };
  }, [onClose]);

  const invoiceNumber = `INV-${order.orderNumber}`;
  const paymentLabel = order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Bank Transfer';

  const whatsappSummary = [
    `*${settings.storeName} — Invoice ${invoiceNumber}*`,
    `Order: ${order.orderNumber}`,
    `Date: ${formatShortDate(order.createdAt)}`,
    `Customer: ${order.customerName} (${order.phone})`,
    `City: ${order.city}`,
    '',
    ...order.items.map(
      (i) => `• ${i.name} x${i.quantity} — ${formatPKR(i.unitPrice * i.quantity)}`
    ),
    '',
    `Subtotal: ${formatPKR(order.subtotal)}`,
    ...(order.discount > 0 ? [`Discount: -${formatPKR(order.discount)}`] : []),
    `Shipping: ${order.shipping === 0 ? 'Free' : formatPKR(order.shipping)}`,
    `*Total Payable: ${formatPKR(order.total)}*`,
    `Payment: ${paymentLabel} (${order.paymentStatus || 'Pending'})`,
    `Status: ${order.status}`,
  ].join('\n');

  const whatsappHref = buildWhatsAppLink(
    order.whatsapp || order.phone || settings.whatsapp,
    whatsappSummary
  );

  const handleDownloadHtml = () => {
    const rowsHtml = order.items
      .map(
        (item, idx) => `
        <tr>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;">${idx + 1}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;">
            <div style="font-weight:600;color:#0B1F3A;">${escapeHtml(item.name)}</div>
            <div style="font-size:12px;color:#64748b;">${escapeHtml(item.model)}${
              item.isDealerPrice ? ' · Wholesale Dealer Rate' : ''
            }</div>
          </td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-size:12px;color:#475569;">${escapeHtml(item.sku)}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;">${escapeHtml(item.quantity)}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;">${escapeHtml(formatPKR(item.unitPrice))}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;font-weight:600;color:#0B1F3A;">${escapeHtml(formatPKR(item.unitPrice * item.quantity))}</td>
        </tr>`
      )
      .join('');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(invoiceNumber)} — ${escapeHtml(settings.storeName)}</title>
</head>
<body style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f4f6f9;margin:0;padding:24px;color:#0f172a;">
  <div style="max-width:780px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:32px;">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:2px solid #0B1F3A;padding-bottom:20px;">
      <div>
        <h1 style="margin:0;font-size:24px;color:#0B1F3A;">${escapeHtml(settings.storeName)}</h1>
        <p style="margin:4px 0 0;font-size:13px;color:#2563EB;font-weight:600;">${escapeHtml(settings.tagline)}</p>
        <p style="margin:8px 0 0;font-size:12px;color:#475569;">${escapeHtml(settings.address)}<br/>Phone: ${escapeHtml(settings.phone)} · WhatsApp: ${escapeHtml(settings.whatsapp)}<br/>Email: ${escapeHtml(settings.email)}</p>
      </div>
      <div style="text-align:right;">
        <div style="font-size:12px;font-weight:700;color:#2563EB;letter-spacing:0.08em;">INVOICE</div>
        <div style="font-family:monospace;font-size:18px;font-weight:700;color:#0B1F3A;margin-top:4px;">${escapeHtml(invoiceNumber)}</div>
        <div style="font-size:12px;color:#475569;margin-top:6px;">Order #: ${escapeHtml(order.orderNumber)}<br/>Date: ${escapeHtml(formatShortDate(order.createdAt))}<br/>Status: ${escapeHtml(order.status)}</div>
      </div>
    </div>

    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:16px;margin:20px 0;padding:14px;background:#f8fafc;border-radius:8px;font-size:13px;">
      <div>
        <div style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:700;">Bill / Ship To</div>
        <div style="font-weight:700;color:#0B1F3A;margin-top:4px;">${escapeHtml(order.customerName)}</div>
        <div>${escapeHtml(order.address)}, ${escapeHtml(order.city)}</div>
        <div>Phone: ${escapeHtml(order.phone)}${order.whatsapp ? ` · WA: ${escapeHtml(order.whatsapp)}` : ''}</div>
        ${order.email ? `<div>Email: ${escapeHtml(order.email)}</div>` : ''}
      </div>
      <div style="text-align:right;">
        <div style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:700;">Payment</div>
        <div style="font-weight:700;color:#0B1F3A;margin-top:4px;">${escapeHtml(paymentLabel)}</div>
        <div>Status: ${escapeHtml(order.paymentStatus || 'Pending')}</div>
      </div>
    </div>

    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:16px;">
      <thead>
        <tr style="background:#0B1F3A;color:#fff;">
          <th style="padding:10px 8px;text-align:left;">#</th>
          <th style="padding:10px 8px;text-align:left;">Product / Model</th>
          <th style="padding:10px 8px;text-align:left;">SKU</th>
          <th style="padding:10px 8px;text-align:right;">Qty</th>
          <th style="padding:10px 8px;text-align:right;">Unit Price</th>
          <th style="padding:10px 8px;text-align:right;">Total</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div style="margin-top:20px;margin-left:auto;max-width:280px;font-size:13px;">
      <div style="display:flex;justify-content:space-between;padding:5px 0;color:#475569;"><span>Subtotal</span><span style="font-family:monospace;">${escapeHtml(formatPKR(order.subtotal))}</span></div>
      ${order.discount > 0 ? `<div style="display:flex;justify-content:space-between;padding:5px 0;color:#047857;"><span>Discount</span><span style="font-family:monospace;">-${escapeHtml(formatPKR(order.discount))}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;padding:5px 0;color:#475569;"><span>Shipping</span><span style="font-family:monospace;">${order.shipping === 0 ? 'Free' : escapeHtml(formatPKR(order.shipping))}</span></div>
      <div style="display:flex;justify-content:space-between;padding:10px 0 0;margin-top:6px;border-top:2px solid #0B1F3A;font-size:16px;font-weight:700;color:#0B1F3A;"><span>Total Payable</span><span style="font-family:monospace;">${escapeHtml(formatPKR(order.total))}</span></div>
    </div>

    ${order.notes ? `<div style="margin-top:20px;padding:12px;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;color:#334155;"><strong>Order Notes:</strong> ${escapeHtml(order.notes)}</div>` : ''}
    ${order.paymentMethod === 'Bank Transfer' && settings.bankDetails ? `<div style="margin-top:12px;padding:12px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;font-size:12px;color:#1e3a8a;"><strong>Bank Transfer Instructions:</strong> ${escapeHtml(settings.bankDetails)}</div>` : ''}

    <div style="margin-top:28px;padding-top:14px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;text-align:center;">
      Thank you for shopping with ${escapeHtml(settings.storeName)}.
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoiceNumber}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify(`Downloaded ${invoiceNumber}.html`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050811]/70 flex items-center justify-center p-3 sm:p-6 overflow-y-auto invoice-modal-backdrop"
      onClick={onClose}
    >
      <div
        className="invoice-print-area bg-white rounded-xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar */}
        <div className="no-print sticky top-0 z-10 bg-[#0B1F3A] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2 rounded-t-xl">
          <div className="text-[13px] font-semibold font-mono">{invoiceNumber}</div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="h-8 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#0B1F3A] pb-5">
            <div className="space-y-2">
              <BrandLogo />
              <div className="text-[12px] text-slate-600 leading-relaxed">
                <p>{settings.address}</p>
                <p>
                  Phone: <span className="font-mono text-[#0B1F3A]">{settings.phone}</span> · WhatsApp:{' '}
                  <span className="font-mono text-[#0B1F3A]">{settings.whatsapp}</span>
                </p>
                <p>{settings.email}</p>
              </div>
            </div>
            <div className="text-start sm:text-end">
              <p className="text-[11px] font-bold tracking-widest text-[#2563EB] uppercase">Invoice</p>
              <p className="font-mono text-[20px] font-bold text-[#0B1F3A] mt-0.5">{invoiceNumber}</p>
              <div className="text-[12px] text-slate-600 mt-2 space-y-0.5">
                <p>Order #: <span className="font-mono font-semibold text-[#0B1F3A]">{order.orderNumber}</span></p>
                <p>Date: {formatShortDate(order.createdAt)}</p>
                <p>Status: <span className="font-semibold text-[#2563EB]">{order.status}</span></p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F4F6F9] border border-slate-200 rounded-lg p-4 text-[13px]">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Bill / Ship To</p>
              <p className="font-bold text-[#0B1F3A]">{order.customerName}</p>
              <p className="text-slate-700">{order.address}, {order.city}</p>
              <p className="text-slate-600 font-mono text-[12px]">
                {order.phone}{order.whatsapp ? ` · WA: ${order.whatsapp}` : ''}
              </p>
              {order.email && <p className="text-slate-600 text-[12px]">{order.email}</p>}
            </div>
            <div className="space-y-1 sm:text-end">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Payment Details</p>
              <p className="font-bold text-[#0B1F3A]">{paymentLabel}</p>
              <p
                className={`text-[12px] font-semibold ${
                  order.paymentStatus === 'Paid'
                    ? 'text-emerald-700'
                    : order.paymentStatus === 'Refunded'
                    ? 'text-red-600'
                    : 'text-amber-700'
                }`}
              >
                Payment Status: {order.paymentStatus || 'Pending'}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-start text-[13px]">
              <thead className="bg-[#0B1F3A] text-white text-[12px]">
                <tr>
                  <th className="py-2.5 px-3 text-start font-medium">#</th>
                  <th className="py-2.5 px-3 text-start font-medium">Product / Model</th>
                  <th className="py-2.5 px-3 text-start font-medium">SKU</th>
                  <th className="py-2.5 px-3 text-end font-medium">Qty</th>
                  <th className="py-2.5 px-3 text-end font-medium">Unit Price</th>
                  <th className="py-2.5 px-3 text-end font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {order.items.map((item, idx) => (
                  <tr key={`${item.productId}-${idx}`}>
                    <td className="py-2.5 px-3 text-slate-500 font-mono text-[12px]">{idx + 1}</td>
                    <td className="py-2.5 px-3">
                      <p className="font-semibold text-[#0B1F3A]">{item.name}</p>
                      <p className="text-[12px] text-slate-500">
                        {item.model}
                        {item.isDealerPrice ? ' · Wholesale Dealer Rate' : ''}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[12px] text-slate-500">{item.sku}</td>
                    <td className="py-2.5 px-3 text-end font-mono tabular-nums">{item.quantity}</td>
                    <td className="py-2.5 px-3 text-end font-mono tabular-nums">{formatPKR(item.unitPrice)}</td>
                    <td className="py-2.5 px-3 text-end font-mono font-semibold text-[#0B1F3A] tabular-nums">
                      {formatPKR(item.unitPrice * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col items-end">
            <div className="w-full sm:w-72 space-y-2 text-[13px]">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatPKR(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="font-mono tabular-nums">-{formatPKR(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="font-mono tabular-nums">
                  {order.shipping === 0 ? 'Free' : formatPKR(order.shipping)}
                </span>
              </div>
              <div className="flex justify-between text-[16px] font-bold text-[#0B1F3A] pt-2.5 border-t-2 border-[#0B1F3A]">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums">{formatPKR(order.total)}</span>
              </div>
            </div>
          </div>

          {order.notes && (
            <div className="text-[12px] text-slate-700 border border-slate-200 rounded-lg p-3">
              <strong className="text-[#0B1F3A]">Order Notes:</strong> {order.notes}
            </div>
          )}

          {order.paymentMethod === 'Bank Transfer' && settings.bankDetails && (
            <div className="text-[12px] text-[#1E3A8A] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg p-3">
              <strong>Bank Transfer Instructions:</strong> {settings.bankDetails}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 text-center text-[12px] text-slate-500">
            Thank you for shopping with {settings.storeName} · {settings.tagline}
          </div>
        </div>
      </div>
    </div>
  );
}
