import React from 'react';
import { FileText, MessageCircle, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppLink, formatPKR } from '../lib/format';
import { ResilientImage } from './Media';

export function CartView() {
  const {
    state,
    navigate,
    updateCartQty,
    removeFromCart,
    clearCart,
    getUnitPrice,
    currentUser,
    submitQuotation,
    notify,
  } = useStore();

  const items = state.cart
    .map((c) => {
      const product = state.products.find((p) => p.id === c.productId);
      if (!product) return null;
      const { price, isDealer } = getUnitPrice(product);
      return { ...c, product, unitPrice: price, isDealer, lineTotal: price * c.quantity };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const shipping = subtotal === 0 || subtotal >= state.settings.freeShippingThreshold ? 0 : state.settings.shippingFee;
  const remainingForFree = Math.max(0, state.settings.freeShippingThreshold - subtotal);
  const grandTotal = subtotal + shipping;

  const waSummary = items
    .map((i) => `• ${i.product.name} (${i.product.model}) x${i.quantity} = ${formatPKR(i.lineTotal)}`)
    .join('\n');
  const waLink = buildWhatsAppLink(
    state.settings.whatsapp,
    `Hello ${state.settings.storeName}, here is my order summary:\n${waSummary}\nTotal: ${formatPKR(grandTotal)}`
  );

  const convertToQuotation = () => {
    if (!items.length) return;
    submitQuotation({
      customerName: currentUser?.name || 'Guest Customer',
      businessName: currentUser?.businessName,
      email: currentUser?.email || 'pending@customer.local',
      phone: currentUser?.phone || 'Not provided',
      notes: 'Converted directly from Shopping Cart.',
      items: items.map((i) => ({
        productId: i.product.id,
        sku: i.product.sku,
        name: i.product.name,
        model: i.product.model,
        quantity: i.quantity,
        requestedPrice: i.product.dealerPrice,
      })),
    });
    notify('Cart items submitted as a quotation request.');
    navigate({ path: '/quotations' });
  };

  if (items.length === 0) {
    return (
      <div className="bg-[#F4F6F9] py-20 px-4">
        <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-10 text-center">
          <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h1 className="font-display text-[22px] font-bold text-[#0B1F3A]">Your cart is empty</h1>
          <p className="text-[14px] text-slate-600 mt-1.5">
            Explore smartphones, chargers, earbuds, and spare parts to start your order.
          </p>
          <button
            type="button"
            onClick={() => navigate({ path: '/shop' })}
            className="mt-6 h-11 px-6 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[14px] font-semibold transition-colors"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F4F6F9] py-8 min-h-[70vh]">
      <div className="max-w-7xl mx-auto px-4 lg:px-6">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-[28px] font-bold text-[#0B1F3A]">Shopping Cart</h1>
            <p className="text-[13px] text-slate-600 mt-0.5 tabular-nums">
              {items.reduce((s, i) => s + i.quantity, 0)} items selected
            </p>
          </div>
          <button
            type="button"
            onClick={clearCart}
            className="text-[13px] font-medium text-red-600 hover:underline"
          >
            Clear Cart
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Items */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {items.map((item) => (
              <div key={item.productId} className="p-4 sm:p-5 flex gap-4">
                <button
                  type="button"
                  onClick={() => navigate({ path: '/product', productId: item.productId })}
                  className="w-24 h-20 rounded-lg overflow-hidden bg-[#F4F6F9] border border-slate-200 shrink-0"
                >
                  <ResilientImage
                    src={item.product.images[0]}
                    alt={item.product.name}
                    className="w-full h-full object-cover"
                  />
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => navigate({ path: '/product', productId: item.productId })}
                        className="font-display text-[15px] font-semibold text-[#0B1F3A] hover:text-[#2563EB] text-start line-clamp-1"
                      >
                        {item.product.name}
                      </button>
                      <p className="text-[12px] text-slate-500 mt-0.5">
                        {item.product.model} · SKU {item.product.sku}
                        {item.isDealer ? ' · Dealer Rate' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      aria-label={`Remove ${item.product.name}`}
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-[#F4F6F9]"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center font-mono text-[13px] tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-[#F4F6F9]"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-end">
                      <p className="font-mono text-[15px] font-semibold text-[#0B1F3A] tabular-nums">
                        {formatPKR(item.lineTotal)}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {formatPKR(item.unitPrice)} each
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4 lg:sticky lg:top-32">
            <h2 className="font-display text-[17px] font-bold text-[#0B1F3A]">Order Summary</h2>

            {remainingForFree > 0 ? (
              <div className="text-[12px] text-slate-600 bg-[#EFF6FF] border border-[#2563EB]/20 rounded-lg p-3">
                Add <strong className="font-mono text-[#0B1F3A]">{formatPKR(remainingForFree)}</strong> more for free shipping.
              </div>
            ) : (
              <div className="text-[12px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                Free shipping unlocked for this order.
              </div>
            )}

            <div className="space-y-2.5 text-[14px] pt-1">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#0B1F3A]">{formatPKR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="font-mono tabular-nums text-[#0B1F3A]">
                  {shipping === 0 ? 'Free' : formatPKR(shipping)}
                </span>
              </div>
              <div className="border-t border-slate-200 pt-3 flex justify-between font-semibold text-[16px] text-[#0B1F3A]">
                <span>Grand Total</span>
                <span className="font-mono tabular-nums">{formatPKR(grandTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate({ path: '/checkout' })}
              className="w-full h-11 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[14px] font-semibold transition-colors"
            >
              Proceed to Checkout
            </button>

            <button
              type="button"
              onClick={convertToQuotation}
              className="w-full h-10 rounded-lg border border-slate-300 hover:border-[#0B1F3A] text-[#0B1F3A] text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <FileText className="w-4 h-4" />
              <span>Request Quotation for Cart</span>
            </button>

            {waLink && (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-10 rounded-lg border border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send Cart on WhatsApp</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => navigate({ path: '/shop' })}
              className="w-full text-[13px] font-medium text-slate-600 hover:text-[#0B1F3A]"
            >
              ← Continue Shopping
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
}
