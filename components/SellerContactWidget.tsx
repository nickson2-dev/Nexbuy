import React, { useState } from 'react';
import { Phone, Mail, MessageCircle, X, Headphones, ArrowUpRight } from 'lucide-react';
import { SELLER_CONTACT } from '../constants';

const SellerContactWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-[250] flex flex-col items-end">
      {isOpen && (
        <div className="mb-3 w-[320px] bg-white rounded-[28px] shadow-[0_24px_60px_rgba(15,23,42,0.2)] border border-slate-100 overflow-hidden animate-slide-up">
          <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
                <Headphones size={20} className="text-white" />
              </div>
              <div>
                <h4 className="font-black text-sm uppercase tracking-tight">Talk to Seller</h4>
                <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                  Direct Order & Support
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 hover:bg-white/10 rounded-xl transition-colors text-slate-400 hover:text-white"
              aria-label="Close Seller Contact"
            >
              <X size={18} />
            </button>
          </div>

          <div className="p-5 space-y-3 bg-slate-50/70">
            <a
              href={`https://wa.me/${SELLER_CONTACT.whatsappNumber}?text=${encodeURIComponent(
                "Hello Nexota, I would like to buy / inquire about a product."
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl transition-all shadow-lg shadow-emerald-600/20 group"
            >
              <div className="flex items-center gap-3">
                <MessageCircle size={20} />
                <div>
                  <p className="text-xs font-black uppercase tracking-wider">WhatsApp Seller</p>
                  <p className="text-[11px] text-emerald-100 font-semibold">{SELLER_CONTACT.phoneRaw}</p>
                </div>
              </div>
              <ArrowUpRight size={18} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </a>

            <a
              href={`tel:${SELLER_CONTACT.phoneRaw}`}
              className="flex items-center justify-between p-4 bg-white hover:bg-slate-100 text-slate-900 rounded-2xl border border-slate-200 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                  <Phone size={18} />
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider">Call Now</p>
                  <p className="text-[11px] text-slate-500 font-bold">{SELLER_CONTACT.phoneRaw}</p>
                </div>
              </div>
              <ArrowUpRight size={16} className="text-slate-400 group-hover:text-indigo-600 transition-colors" />
            </a>

            <a
              href={`mailto:${SELLER_CONTACT.email}?subject=${encodeURIComponent(
                "Nexota Order & Product Inquiry"
              )}`}
              className="flex items-center justify-between p-4 bg-white hover:bg-slate-100 text-slate-900 rounded-2xl border border-slate-200 transition-all group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 bg-slate-100 text-slate-700 rounded-xl flex items-center justify-center shrink-0">
                  <Mail size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black uppercase tracking-wider">Email Seller</p>
                  <p className="text-[11px] text-slate-500 font-bold truncate">{SELLER_CONTACT.email}</p>
                </div>
              </div>
              <ArrowUpRight size={16} className="text-slate-400 group-hover:text-indigo-600 transition-colors shrink-0" />
            </a>

            <p className="text-[10px] text-center text-slate-400 font-bold uppercase tracking-widest pt-1">
              Cash on Delivery • {SELLER_CONTACT.location}
            </p>
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 px-5 h-14 bg-slate-900 hover:bg-emerald-600 text-white rounded-full shadow-2xl border border-white/10 transition-all active:scale-95 group"
        aria-label="Talk to Seller"
      >
        <div className="relative flex items-center justify-center">
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping" />
          <Phone size={20} className="text-emerald-400 group-hover:text-white transition-colors" />
        </div>
        <span className="text-xs font-black uppercase tracking-widest hidden sm:inline">
          Talk to Seller
        </span>
      </button>
    </div>
  );
};

export default SellerContactWidget;
