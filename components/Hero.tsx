import React from 'react';
import { ChevronRight, Phone, Mail, Truck, ShieldCheck, MessageCircle, ArrowRight } from 'lucide-react';
import { Product } from '../types';
import { SELLER_CONTACT } from '../constants';
import { useCurrency } from '../src/context/CurrencyContext';

interface HeroProps {
  products: Product[];
  onShopNow: () => void;
  onSelectProduct: (product: Product) => void;
}

const Hero: React.FC<HeroProps> = ({ products, onShopNow, onSelectProduct }) => {
  const { formatPrice } = useCurrency();
  const featuredProducts = products.slice(0, 4);

  return (
    <section className="relative bg-slate-950 text-white border-b border-slate-800 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-emerald-600/15 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-10 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-emerald-500/15 border border-emerald-400/30 rounded-full text-emerald-300 text-xs font-bold">
              <Truck size={14} />
              <span>Cash on Delivery Across Uganda</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] text-white">
              Quality Electronics &amp; Tech Gear,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400">
                Delivered to Your Door.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
              Browse verified inventory curated directly by Nexota Store Uganda. Pay cash upon delivery or reach our seller anytime on WhatsApp, phone, or email.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={onShopNow}
                className="w-full sm:w-auto px-7 py-3.5 bg-white text-slate-950 hover:bg-indigo-50 rounded-xl font-bold text-sm transition-all active:scale-95 flex items-center justify-center gap-2 shadow-lg"
              >
                Shop Collection
                <ChevronRight size={18} />
              </button>

              <a
                href={`https://wa.me/${SELLER_CONTACT.whatsappNumber}?text=${encodeURIComponent(
                  'Hello Nexota, I would like to inquire about ordering a product.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-6 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2"
              >
                <MessageCircle size={17} />
                WhatsApp {SELLER_CONTACT.phoneRaw}
              </a>

              <a
                href={`tel:${SELLER_CONTACT.phoneRaw}`}
                className="w-full sm:w-auto px-5 py-3.5 bg-white/10 hover:bg-white/15 border border-white/15 text-white rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2"
              >
                <Phone size={16} className="text-indigo-300" />
                Call Seller
              </a>
            </div>

            {/* Clean Trust Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
                <span>Admin-Verified Stock</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck size={16} className="text-indigo-400 shrink-0" />
                <span>Pay on Delivery</span>
              </div>
              <a
                href={`mailto:${SELLER_CONTACT.email}`}
                className="flex items-center gap-2 hover:text-white transition-colors col-span-2 sm:col-span-1 truncate"
              >
                <Mail size={16} className="text-sky-400 shrink-0" />
                <span className="truncate">{SELLER_CONTACT.email}</span>
              </a>
            </div>
          </div>

          {/* Right Featured Showcase (only when admin products exist) */}
          <div className="lg:col-span-5">
            {featuredProducts.length > 0 ? (
              <div className="bg-white/5 border border-white/10 rounded-3xl p-4 sm:p-5 backdrop-blur-md">
                <div className="flex items-center justify-between mb-3 px-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Featured In Stock
                  </span>
                  <button
                    onClick={onShopNow}
                    className="text-xs font-semibold text-indigo-300 hover:text-white flex items-center gap-1"
                  >
                    View all <ArrowRight size={13} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {featuredProducts.map((product) => (
                    <button
                      key={product.id}
                      onClick={() => onSelectProduct(product)}
                      className="bg-slate-900/90 hover:bg-slate-800 border border-white/10 rounded-2xl p-2.5 text-left transition-all group"
                    >
                      <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-800 mb-2">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <p className="text-xs font-bold text-white truncate">{product.name}</p>
                      <p className="text-xs font-black text-emerald-400 mt-0.5">{formatPrice(product.price)}</p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-4">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Direct Order Desk
                </p>
                <h2 className="text-xl font-bold text-white">
                  Need a specific laptop, phone, or accessory?
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Reach our Kampala store directly to check stock availability, request pricing in UGX, or schedule Cash on Delivery.
                </p>
                <div className="space-y-2 pt-2 text-sm">
                  <a
                    href={`tel:${SELLER_CONTACT.phoneRaw}`}
                    className="flex items-center gap-2.5 font-bold text-white hover:text-emerald-400 transition-colors"
                  >
                    <Phone size={16} className="text-emerald-400" />
                    {SELLER_CONTACT.phoneRaw}
                  </a>
                  <a
                    href={`mailto:${SELLER_CONTACT.email}`}
                    className="flex items-center gap-2.5 font-medium text-slate-300 hover:text-indigo-300 transition-colors break-all"
                  >
                    <Mail size={16} className="text-indigo-400 shrink-0" />
                    {SELLER_CONTACT.email}
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
