import React, { useState, useEffect, useMemo } from 'react';
import { Product } from '../types';
import { ChevronLeft, ChevronRight, ShoppingCart, Heart, ShieldCheck, Truck, Star, Share2, Phone, Mail, MessageCircle, Check } from 'lucide-react';
import { useCurrency } from '../src/context/CurrencyContext';
import { SELLER_CONTACT } from '../constants';

interface ProductPageProps {
  product: Product;
  allProducts?: Product[];
  onSelectProduct?: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  wishlist: Product[];
  onBack: () => void;
}

const ProductPage: React.FC<ProductPageProps> = ({
  product,
  allProducts = [],
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
  wishlist,
  onBack,
}) => {
  const { formatPrice } = useCurrency();
  const isInWishlist = wishlist.some(p => p.id === product.id);
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0] || '');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  const relatedProducts = useMemo(() => {
    const others = allProducts.filter(p => p.id !== product.id);
    const sameCategory = others.filter(p => p.category === product.category);
    const remaining = others.filter(p => p.category !== product.category);
    return [...sameCategory, ...remaining].slice(0, 4);
  }, [allProducts, product.id, product.category]);

  const galleryImages = useMemo(() => {
    const list = [
      ...(product.image ? [product.image] : []),
      ...(Array.isArray(product.images) ? product.images : []),
    ].filter(Boolean);
    return Array.from(new Set(list));
  }, [product.image, product.images]);

  useEffect(() => {
    setActiveImageIndex(0);
  }, [product.id]);

  const outOfStock = product.stock <= 0;

  useEffect(() => {
    const prevTitle = document.title;
    const prevDesc = document.querySelector('meta[name="description"]')?.getAttribute('content');

    document.title = `${product.name} | Nexota Store Uganda`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', product.description.slice(0, 160));
    }

    return () => {
      document.title = prevTitle;
      if (metaDesc && prevDesc) {
        metaDesc.setAttribute('content', prevDesc);
      }
    };
  }, [product.name, product.description]);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?product=${encodeURIComponent(product.id)}`;
    const shareText = `Check out ${product.name} (${formatPrice(product.price)}) on Nexota Store Uganda!`;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, text: shareText, url: shareUrl });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText} - ${shareUrl}`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // ignore
    }
  };

  const whatsappOrderUrl = `https://wa.me/${SELLER_CONTACT.whatsappNumber}?text=${encodeURIComponent(
    `Hello Nexota, I want to buy "${product.name}" (SKU: ${product.sku || product.id}) priced at ${formatPrice(product.price)}${selectedColor ? ` [Color: ${selectedColor}]` : ''}.`
  )}`;

  const emailOrderUrl = `mailto:${SELLER_CONTACT.email}?subject=${encodeURIComponent(
    `Order Inquiry: ${product.name}`
  )}&body=${encodeURIComponent(
    `Hello,\n\nI would like to buy / ask about:\nProduct: ${product.name}\nPrice: ${formatPrice(product.price)}\n\nPlease let me know delivery availability.`
  )}`;

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-10 animate-fade-in">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-400 hover:text-indigo-600 font-black uppercase text-[10px] tracking-widest mb-10 transition-all group"
      >
        <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        Return to Catalog
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-16">
        {/* Visual Column */}
        <div className="lg:col-span-7 space-y-6">
          <div className="aspect-square rounded-[32px] md:rounded-[48px] overflow-hidden bg-white border border-slate-100 shadow-sm relative group">
            <img
              src={galleryImages[activeImageIndex] || product.image}
              alt={`${product.name} view ${activeImageIndex + 1}`}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute top-4 md:top-6 left-4 md:left-6 z-10 flex items-center gap-2">
              <span className="bg-slate-900/85 backdrop-blur-md text-indigo-300 text-[9px] md:text-[10px] font-black px-3.5 md:px-4 py-1.5 md:py-2 rounded-full uppercase tracking-[0.2em] border border-white/10">
                SKU: {product.sku || `NX-${product.id.slice(-6).toUpperCase()}`}
              </span>
              {galleryImages.length > 1 && (
                <span className="bg-white/90 backdrop-blur-md text-slate-900 text-[9px] md:text-[10px] font-black px-3 py-1.5 md:py-2 rounded-full uppercase tracking-widest shadow">
                  {activeImageIndex + 1} / {galleryImages.length}
                </span>
              )}
            </div>

            {galleryImages.length > 1 && (
              <>
                <button
                  onClick={() => setActiveImageIndex(prev => (prev - 1 + galleryImages.length) % galleryImages.length)}
                  aria-label="Previous image"
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-white/90 hover:bg-white text-slate-900 rounded-full flex items-center justify-center shadow-lg transition-all"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  onClick={() => setActiveImageIndex(prev => (prev + 1) % galleryImages.length)}
                  aria-label="Next image"
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-white/90 hover:bg-white text-slate-900 rounded-full flex items-center justify-center shadow-lg transition-all"
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}

            <button
              onClick={() => onToggleWishlist(product)}
              aria-label="Toggle Wishlist"
              className={`absolute top-4 md:top-6 right-4 md:right-6 z-10 w-12 h-12 rounded-full flex items-center justify-center shadow-xl transition-all ${
                isInWishlist ? 'bg-pink-500 text-white' : 'bg-white/90 backdrop-blur-md text-slate-400 hover:text-pink-500'
              }`}
            >
              <Heart size={22} fill={isInWishlist ? 'currentColor' : 'none'} />
            </button>
          </div>

          {galleryImages.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
              {galleryImages.map((imgSrc, idx) => (
                <button
                  key={`${idx}-${imgSrc.slice(-12)}`}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`w-20 h-20 rounded-2xl overflow-hidden border-2 shrink-0 transition-all bg-white ${
                    activeImageIndex === idx
                      ? 'border-indigo-600 ring-2 ring-indigo-200 scale-105'
                      : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={imgSrc} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="bg-white p-6 md:p-10 rounded-[32px] md:rounded-[48px] border border-slate-100">
            <h3 className="text-[10px] md:text-xs font-black text-slate-400 uppercase tracking-[0.3em] mb-4">Product Overview</h3>
            <p className="text-lg md:text-xl text-slate-600 leading-relaxed font-medium mb-8">
              {product.description}
            </p>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 md:gap-6">
              <div className="flex items-start gap-4 p-4 md:p-6 bg-slate-50 rounded-2xl md:rounded-3xl">
                <ShieldCheck className="text-indigo-600 shrink-0" size={22} />
                <div>
                  <h4 className="font-bold text-slate-900 text-xs md:text-sm">Verified Quality</h4>
                  <p className="text-[11px] text-slate-500 mt-1">Inspected and guaranteed by Nexota Store.</p>
                </div>
              </div>
              <div className="flex items-start gap-4 p-4 md:p-6 bg-slate-50 rounded-2xl md:rounded-3xl">
                <Truck className="text-emerald-600 shrink-0" size={22} />
                <div>
                  <h4 className="font-bold text-slate-900 text-xs md:text-sm">Cash on Delivery</h4>
                  <p className="text-[11px] text-slate-500 mt-1">Pay when your item arrives at your door.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Column */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="sticky top-28 space-y-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <span className="px-3 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-widest rounded-full">
                  {product.category}
                </span>
                <div className="flex items-center gap-1 text-yellow-500 text-xs font-black">
                  <Star size={14} fill="currentColor" />
                  {product.rating || 5.0}
                </div>
              </div>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-slate-900 tracking-tighter leading-none italic uppercase mb-4">
                {product.name}
              </h1>

              <div className="flex items-baseline gap-4">
                <span className="text-4xl md:text-5xl font-black text-slate-900 tracking-tighter">
                  {formatPrice(product.price)}
                </span>
                {outOfStock ? (
                  <span className="text-red-500 font-black text-xs uppercase tracking-widest">Out of Stock</span>
                ) : (
                  <span className="text-emerald-600 font-black text-xs uppercase tracking-widest">
                    In Stock ({product.stock} available)
                  </span>
                )}
              </div>
            </div>

            {product.colors && product.colors.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Color</h4>
                <div className="flex gap-3">
                  {product.colors.map(color => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      aria-label={`Color ${color}`}
                      className={`w-11 h-11 rounded-2xl border-2 transition-all p-1 ${
                        selectedColor === color ? 'border-indigo-600' : 'border-slate-200'
                      }`}
                    >
                      <div className="w-full h-full rounded-xl shadow-inner" style={{ backgroundColor: color }} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {product.specs && Object.keys(product.specs).length > 0 && (
              <div className="space-y-3">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Specifications</h4>
                <div className="grid grid-cols-1 gap-2.5">
                  {Object.entries(product.specs).map(([key, val]) => (
                    <div key={key} className="flex justify-between items-center p-4 bg-white rounded-2xl border border-slate-100">
                      <span className="text-xs font-bold text-slate-400">{key}</span>
                      <span className="text-sm font-black text-slate-900">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Main Actions */}
            <div className="space-y-3 pt-2">
              <button
                disabled={outOfStock}
                onClick={() => !outOfStock && onAddToCart(product)}
                className="w-full h-16 bg-slate-900 disabled:bg-slate-300 text-white rounded-2xl font-black text-lg hover:bg-indigo-600 transition-all active:scale-95 shadow-xl flex items-center justify-center gap-3"
              >
                <ShoppingCart size={22} />
                {outOfStock ? 'Currently Out of Stock' : 'Add to Cart (Cash on Delivery)'}
              </button>

              {/* Direct Buy / Talk to Seller */}
              <div className="p-5 bg-emerald-50/70 border border-emerald-100 rounded-3xl space-y-3">
                <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">
                  Buy Directly or Talk to Seller
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <a
                    href={whatsappOrderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md"
                  >
                    <MessageCircle size={16} /> WhatsApp Seller
                  </a>
                  <a
                    href={`tel:${SELLER_CONTACT.phoneRaw}`}
                    className="h-12 bg-white hover:bg-slate-50 text-slate-900 border border-slate-200 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                  >
                    <Phone size={16} className="text-emerald-600" /> {SELLER_CONTACT.phoneRaw}
                  </a>
                </div>
                <a
                  href={emailOrderUrl}
                  className="w-full h-11 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all"
                >
                  <Mail size={15} className="text-indigo-600" /> Email: {SELLER_CONTACT.email}
                </a>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  onClick={handleShare}
                  className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-slate-900 transition-colors"
                >
                  {copiedLink ? <Check size={16} className="text-emerald-600" /> : <Share2 size={16} />}
                  {copiedLink ? 'Link Copied' : 'Share Product'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products Shelf */}
      {relatedProducts.length > 0 && onSelectProduct && (
        <section className="mt-16 pt-12 border-t border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-[11px] font-bold text-indigo-600 uppercase tracking-widest">You May Also Like</p>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">More From Nexota</h2>
            </div>
            <button onClick={onBack} className="text-xs font-bold text-indigo-600 hover:underline">
              View All
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {relatedProducts.map(item => (
              <div
                key={item.id}
                onClick={() => onSelectProduct(item)}
                className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden cursor-pointer hover:shadow-lg transition-all group"
              >
                <div className="aspect-square bg-slate-50 overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-4">
                  <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">{item.category}</p>
                  <h3 className="text-sm font-bold text-slate-900 truncate mt-0.5">{item.name}</h3>
                  <p className="text-sm font-black text-slate-900 mt-1.5">{formatPrice(item.price)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductPage;
