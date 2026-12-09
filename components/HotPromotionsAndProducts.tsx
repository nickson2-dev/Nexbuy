import React from 'react';
import { Product, PromotionCard } from '../types';
import { Flame, ArrowRight, ShoppingCart, Star, Tag } from 'lucide-react';
import { useCurrency } from '../src/context/CurrencyContext';

export const getSystemHotProducts = (products: Product[]): Product[] => {
  const inStock = products.filter(p => p.stock > 0);
  if (inStock.length === 0) return [];

  const scored = inStock.map((p) => {
    let score = 0;
    if (p.isHot) score += 100;
    if (p.originalPrice && p.originalPrice > p.price) {
      const pct = ((p.originalPrice - p.price) / p.originalPrice) * 100;
      score += 40 + Math.min(40, pct);
    }
    if ((p.rating || 0) >= 4.5) score += 25;
    if (p.stock > 0 && p.stock <= 5) score += 20; // Fast-selling urgency
    if (p.isNew) score += 15;
    const ageHours = p.createdAt
      ? (Date.now() - new Date(p.createdAt).getTime()) / (1000 * 60 * 60)
      : 999;
    if (ageHours < 72) score += 10;
    return { product: p, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 8).map(item => item.product);
};

interface HotPromotionsAndProductsProps {
  promotions: PromotionCard[];
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onFilterCategory: (category: string) => void;
  onShopNow: () => void;
}

const themeClasses: Record<PromotionCard['themeColor'], string> = {
  orange: 'bg-gradient-to-br from-orange-500 via-rose-500 to-red-600 text-white',
  indigo: 'bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 text-white',
  emerald: 'bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 text-white',
  slate: 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-white',
};

const HotPromotionsAndProducts: React.FC<HotPromotionsAndProductsProps> = ({
  promotions,
  products,
  onSelectProduct,
  onAddToCart,
  onFilterCategory,
  onShopNow,
}) => {
  const { formatPrice } = useCurrency();
  const activePromos = promotions.filter(p => p.active);
  const hotProducts = getSystemHotProducts(products);

  if (activePromos.length === 0 && hotProducts.length === 0) {
    return null;
  }

  const handlePromoClick = (promo: PromotionCard) => {
    if (promo.productId) {
      const target = products.find(p => p.id === promo.productId);
      if (target) {
        onSelectProduct(target);
        return;
      }
    }
    if (promo.category) {
      onFilterCategory(promo.category);
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    onShopNow();
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
      {/* Admin-Managed Hot Promotion Cards */}
      {activePromos.length > 0 && (
        <section aria-label="Hot Promotions">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center">
                <Tag size={15} />
              </span>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Hot Promotions
              </h2>
            </div>
          </div>

          <div className={`grid gap-4 ${
            activePromos.length === 1
              ? 'grid-cols-1'
              : activePromos.length === 2
              ? 'grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
          }`}>
            {activePromos.map((promo) => (
              <div
                key={promo.id}
                onClick={() => handlePromoClick(promo)}
                className={`relative rounded-2xl p-5 sm:p-6 overflow-hidden cursor-pointer shadow-md hover:shadow-xl transition-all hover:-translate-y-0.5 flex items-center justify-between gap-4 min-h-[140px] ${
                  themeClasses[promo.themeColor || 'orange']
                }`}
              >
                <div className="relative z-10 space-y-2 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-[10px] font-black uppercase tracking-wider">
                      <Flame size={11} /> {promo.badgeText || 'HOT DEAL'}
                    </span>
                    {promo.discountLabel && (
                      <span className="px-2.5 py-0.5 rounded-full bg-yellow-300 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                        {promo.discountLabel}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg sm:text-xl font-black leading-tight line-clamp-2">
                    {promo.title}
                  </h3>
                  {promo.subtitle && (
                    <p className="text-xs text-white/85 line-clamp-2 font-medium">
                      {promo.subtitle}
                    </p>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs font-black underline underline-offset-4 pt-1">
                    Shop Now <ArrowRight size={13} />
                  </span>
                </div>

                {promo.image && (
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden bg-white/15 border border-white/20 shrink-0 shadow-lg">
                    <img
                      src={promo.image}
                      alt={promo.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* System Auto-Curated Hot Products Shelf (Walmart/Amazon compact strip) */}
      {hotProducts.length > 0 && (
        <section aria-label="Hot Products">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center">
                <Flame size={15} />
              </span>
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none">
                  Hot Products Right Now
                </h2>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                  Trending items, top deals &amp; fast movers selected automatically
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onShopNow}
              className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1 shrink-0"
            >
              See all <ArrowRight size={13} />
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
            {hotProducts.map((product) => {
              const hasDiscount = product.originalPrice && product.originalPrice > product.price;
              const discountPct = hasDiscount
                ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100)
                : 0;

              return (
                <div
                  key={product.id}
                  className="w-44 sm:w-52 shrink-0 bg-white border border-slate-200/80 hover:border-indigo-300 rounded-2xl p-2.5 flex flex-col justify-between shadow-sm hover:shadow-md transition-all group"
                >
                  <div>
                    <div
                      onClick={() => onSelectProduct(product)}
                      className="relative h-32 sm:h-36 rounded-xl overflow-hidden bg-slate-50 mb-2 cursor-pointer"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black uppercase shadow">
                        <Flame size={10} /> Hot
                      </span>
                      {discountPct > 0 && (
                        <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-yellow-300 text-slate-950 text-[9px] font-black">
                          -{discountPct}%
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 text-[10px] text-amber-500 font-bold mb-0.5">
                      <Star size={10} fill="currentColor" />
                      <span className="text-slate-700">{(product.rating || 5).toFixed(1)}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-400 truncate">{product.category}</span>
                    </div>

                    <h3
                      onClick={() => onSelectProduct(product)}
                      className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug cursor-pointer hover:text-indigo-600 min-h-[2.2em]"
                    >
                      {product.name}
                    </h3>
                  </div>

                  <div className="pt-2 mt-1.5 space-y-2">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="text-sm sm:text-base font-black text-slate-900">
                        {formatPrice(product.price)}
                      </span>
                      {hasDiscount && (
                        <span className="text-[10px] text-slate-400 line-through">
                          {formatPrice(product.originalPrice!)}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onAddToCart(product)}
                      className="w-full h-8 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors active:scale-95"
                    >
                      <ShoppingCart size={13} />
                      + Add
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

export default HotPromotionsAndProducts;
