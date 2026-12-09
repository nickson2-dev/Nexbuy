import React, { useState, useMemo } from 'react';
import { Product } from '../types';
import { Palette, X, Star, TrendingUp, Grid, Sparkles, ArrowUpRight, ShoppingCart, MessageCircle, Phone, Mail } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useCurrency } from '../src/context/CurrencyContext';
import { SELLER_CONTACT } from '../constants';

interface ArtSectorProps {
  products: Product[];
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
  onAddToCart: (product: Product) => void;
  onClose: () => void;
}

const ArtSector: React.FC<ArtSectorProps> = ({ products, isAdmin, onOpenAdmin, onAddToCart, onClose }) => {
  const { formatPrice } = useCurrency();
  const [selectedArt, setSelectedArt] = useState<Product | null>(null);
  const [activeFilter, setActiveFilter] = useState('All');

  const artProducts = useMemo(() => {
    return products.filter(p => p.sector === 'art' || p.category.toLowerCase().includes('art'));
  }, [products]);

  const categories = useMemo(() => ['All', ...new Set(artProducts.map(p => p.category))], [artProducts]);

  const filteredArt = useMemo(() => {
    if (activeFilter === 'All') return artProducts;
    return artProducts.filter(p => p.category === activeFilter);
  }, [artProducts, activeFilter]);

  return (
    <div className="fixed inset-0 z-[200] bg-slate-50 text-slate-900 overflow-y-auto font-sans selection:bg-indigo-100 selection:text-indigo-900">
      <header className="sticky top-0 z-[210] bg-white/90 backdrop-blur-2xl border-b border-slate-200 px-6 py-5 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-600 text-white rounded-2xl cursor-pointer hover:scale-105 transition-transform shadow-lg shadow-indigo-200" onClick={onClose}>
            <Sparkles size={24} />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-black uppercase tracking-tight flex items-center gap-2">
              Digital <span className="text-indigo-600">Art</span>
            </h1>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Curated Nexota Gallery</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && onOpenAdmin && (
            <button
              onClick={() => {
                onClose();
                onOpenAdmin();
              }}
              className="hidden md:flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-indigo-700 transition-all"
            >
              Manage Art Inventory
            </button>
          )}
          <button
            onClick={onClose}
            className="p-2.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
            aria-label="Close Digital Art"
          >
            <X size={24} />
          </button>
        </div>
      </header>

      <main className="relative z-[205] max-w-[1600px] mx-auto p-6 lg:p-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5">
            <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center"><Grid size={28} /></div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Curated Pieces</p>
              <p className="text-2xl font-black text-slate-900">{artProducts.length} {artProducts.length === 1 ? 'Artwork' : 'Artworks'}</p>
            </div>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5">
            <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center"><TrendingUp size={28} /></div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Direct Order Line</p>
              <a href={`tel:${SELLER_CONTACT.phoneRaw}`} className="text-lg font-black text-emerald-600 hover:underline">{SELLER_CONTACT.phoneRaw}</a>
            </div>
          </div>
          <div className="bg-indigo-600 p-6 rounded-3xl text-white flex items-center gap-5 shadow-xl shadow-indigo-100">
            <div className="w-14 h-14 bg-white/20 text-white rounded-2xl flex items-center justify-center"><Mail size={28} /></div>
            <div className="min-w-0">
              <p className="text-[10px] font-black text-indigo-200 uppercase tracking-widest mb-1">Inquiries & Commissions</p>
              <a href={`mailto:${SELLER_CONTACT.email}`} className="text-sm font-black truncate block hover:underline">{SELLER_CONTACT.email}</a>
            </div>
          </div>
        </div>

        {artProducts.length > 0 && (
          <div className="flex flex-wrap gap-3 mb-10">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveFilter(cat)}
                className={`px-6 py-2.5 rounded-full text-sm font-bold transition-all border ${
                  activeFilter === cat
                    ? 'bg-slate-900 border-slate-900 text-white shadow-lg'
                    : 'bg-white border-slate-200 text-slate-500 hover:border-slate-400 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        <div className="columns-1 md:columns-2 lg:columns-3 xl:columns-4 gap-6 space-y-6">
          {filteredArt.map((art, idx) => (
            <motion.div
              key={art.id}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.04 }}
              className="break-inside-avoid group relative bg-white rounded-[28px] border border-slate-200 overflow-hidden cursor-pointer hover:shadow-2xl transition-all duration-300"
              onClick={() => setSelectedArt(art)}
            >
              <div className="relative overflow-hidden">
                <img
                  src={art.image}
                  alt={art.name}
                  className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-indigo-900/0 group-hover:bg-indigo-900/35 transition-colors duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <div className="bg-white text-slate-900 px-5 py-2.5 rounded-full font-black uppercase text-[10px] tracking-widest flex items-center gap-2 shadow-xl">
                    Inspect Piece <ArrowUpRight size={15} />
                  </div>
                </div>
              </div>

              <div className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{art.category}</span>
                  <div className="flex items-center gap-1 text-amber-400">
                    <Star size={12} fill="currentColor" />
                    <span className="text-xs font-bold text-slate-900">{art.rating || 5.0}</span>
                  </div>
                </div>
                <h3 className="text-lg font-black text-slate-900 mb-2">{art.name}</h3>
                <p className="text-indigo-600 font-black text-xl">{formatPrice(art.price)}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {filteredArt.length === 0 && (
          <div className="py-24 text-center bg-white rounded-[40px] border border-dashed border-slate-200">
            <div className="w-20 h-20 bg-slate-100 text-slate-300 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <Palette size={40} />
            </div>
            <h2 className="text-2xl font-black text-slate-900 mb-3">No Digital Art Added Yet</h2>
            <p className="text-slate-500 mb-8 max-w-md mx-auto">
              Only artworks added by the store administrator appear in this gallery. Contact the seller for custom commissions or prints.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <a
                href={`https://wa.me/${SELLER_CONTACT.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-600 text-white px-6 py-3.5 rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center gap-2"
              >
                <MessageCircle size={16} /> WhatsApp {SELLER_CONTACT.phoneRaw}
              </a>
              <button
                onClick={onClose}
                className="bg-slate-900 text-white px-6 py-3.5 rounded-2xl font-bold text-xs uppercase tracking-wider hover:bg-indigo-600 transition-all"
              >
                Back to Store
              </button>
            </div>
          </div>
        )}
      </main>

      <AnimatePresence>
        {selectedArt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[300] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 lg:p-10"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-[40px] w-full max-w-5xl max-h-[90vh] overflow-y-auto flex flex-col lg:flex-row relative shadow-2xl"
            >
              <button
                onClick={() => setSelectedArt(null)}
                className="absolute top-6 right-6 z-10 p-3 bg-slate-100 text-slate-500 rounded-2xl hover:bg-red-50 hover:text-red-500 transition-all"
              >
                <X size={22} />
              </button>

              <div className="lg:w-1/2 relative bg-slate-50 flex items-center justify-center p-8">
                <img
                  src={selectedArt.image}
                  alt={selectedArt.name}
                  className="max-w-full max-h-[450px] object-contain rounded-2xl shadow-xl"
                />
              </div>

              <div className="lg:w-1/2 p-8 lg:p-12 flex flex-col">
                <div className="mb-8">
                  <span className="px-4 py-1.5 bg-indigo-50 text-indigo-600 text-[10px] font-black rounded-full uppercase tracking-widest inline-block mb-4">
                    {selectedArt.category}
                  </span>
                  <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4 leading-tight">
                    {selectedArt.name}
                  </h2>
                  <p className="text-slate-500 text-base leading-relaxed font-medium">
                    {selectedArt.description}
                  </p>
                </div>

                <div className="mb-8">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Price</p>
                  <p className="text-4xl font-black text-indigo-600">{formatPrice(selectedArt.price)}</p>
                </div>

                <div className="mt-auto space-y-3">
                  <button
                    onClick={() => {
                      onAddToCart(selectedArt);
                      setSelectedArt(null);
                    }}
                    className="w-full bg-slate-900 text-white h-16 rounded-2xl font-black uppercase text-sm tracking-widest hover:bg-indigo-600 transition-all flex items-center justify-center gap-3 shadow-xl"
                  >
                    <ShoppingCart size={20} /> Add to Cart (Cash on Delivery)
                  </button>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <a
                      href={`https://wa.me/${SELLER_CONTACT.whatsappNumber}?text=${encodeURIComponent(
                        `Hello Nexota, I want to buy the artwork "${selectedArt.name}" (${formatPrice(selectedArt.price)}).`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-13 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black uppercase text-[11px] tracking-widest flex items-center justify-center gap-2 transition-all"
                    >
                      <MessageCircle size={16} /> WhatsApp Seller
                    </a>
                    <a
                      href={`tel:${SELLER_CONTACT.phoneRaw}`}
                      className="h-13 py-3.5 border border-slate-200 rounded-2xl font-black uppercase text-[11px] tracking-widest hover:bg-slate-50 transition-all flex items-center justify-center gap-2 text-slate-800"
                    >
                      <Phone size={16} className="text-emerald-600" /> {SELLER_CONTACT.phoneRaw}
                    </a>
                  </div>
                  <a
                    href={`mailto:${SELLER_CONTACT.email}?subject=${encodeURIComponent(`Artwork Inquiry: ${selectedArt.name}`)}`}
                    className="w-full py-3 border border-slate-200 rounded-2xl font-bold text-xs hover:bg-slate-50 transition-all flex items-center justify-center gap-2 text-slate-600"
                  >
                    <Mail size={15} className="text-indigo-600" /> {SELLER_CONTACT.email}
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ArtSector;
