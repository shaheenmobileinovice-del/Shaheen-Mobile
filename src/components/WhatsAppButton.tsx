import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppLink } from '../lib/format';

export function WhatsAppButton() {
  const { state, navigate } = useStore();
  const [noticeOpen, setNoticeOpen] = useState(false);

  const link = buildWhatsAppLink(
    state.settings.whatsapp,
    `Hello ${state.settings.storeName}, I would like to enquire about your products.`
  );

  return (
    <div className="fixed bottom-5 end-5 z-40 no-print">
      {noticeOpen && (
        <div className="mb-3 w-80 bg-white border border-slate-200 rounded-xl shadow-xl p-4 text-[13px]">
          <div className="flex items-start justify-between gap-2">
            <p className="font-display font-semibold text-[#0B1F3A]">WhatsApp Not Configured</p>
            <button
              type="button"
              onClick={() => setNoticeOpen(false)}
              className="text-slate-400 hover:text-slate-700"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-slate-600 mt-1.5 leading-relaxed">
            Set your real business WhatsApp number in Admin → Website Settings to enable direct product and order enquiries.
          </p>
          <button
            type="button"
            onClick={() => {
              setNoticeOpen(false);
              navigate({ path: '/admin', tab: 'settings' });
            }}
            className="mt-3 text-[12px] font-semibold text-[#2563EB] hover:underline"
          >
            Open Admin Settings →
          </button>
        </div>
      )}

      {link ? (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="h-12 px-4 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white shadow-lg inline-flex items-center gap-2 text-[13px] font-semibold transition-transform hover:scale-[1.03]"
          aria-label="WhatsApp Enquiry"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      ) : (
        <button
          type="button"
          onClick={() => setNoticeOpen((v) => !v)}
          className="h-12 px-4 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white shadow-lg inline-flex items-center gap-2 text-[13px] font-semibold transition-transform hover:scale-[1.03]"
          aria-label="WhatsApp Enquiry"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="hidden sm:inline">WhatsApp</span>
        </button>
      )}
    </div>
  );
}
