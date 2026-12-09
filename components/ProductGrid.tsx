import React from 'react';
import { Product } from '../types';
import { ShoppingCart, Star, Heart, Truck, AlertCircle, Phone, MessageCircle, ShieldCheck, ArrowUpDown, Check, Flame } from 'lucide-react';
import { useCurrency } from '../src/context/CurrencyContext';
import { SELLER_CONTACT } from '../constants';

export type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'rating';

interface ProductGridProps {
  products: Product[];
  totalCatalogCount?: number;
  hotProductIds?: Set<string>;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  wishlist: Product[];
  onQuickView: (product: Product) => void;
  onProductClick?: (product: Product) => void;
  priceTier?: string;
  setPriceTier?: (tier: string) => void;
  minRating?: number;
  setMinRating?: (rating: number) => void;
  sortBy?: SortOption;
  setSortBy?: (sort: SortOption) => void;
  inStockOnly?: boolean;
  setInStockOnly?: (val: boolean) => void;
  onReset?: () => void;
}

const ProductGrid: React.FC<ProductGridProps> = ({
  products,
  totalCatalogCount,
  hotProductIds,
  isAdmin,
  onOpenAdmin,
  onAddToCart,
  onToggleWishlist,
  wishlist,
  onQuickView,
  onProductClick,
  priceTier = 'all',
  setPriceTier,
  minRating = 0,
  setMinRating,
  sortBy = 'newest',
  setSortBy,
  inStockOnly = false,
  setInStockOnly,
  onReset
}) => {
  const { formatPrice, currency } = useCurrency();
  const isInWishlist = (id: string) => wishlist.some(p => p.id === id);
  const isStoreEmpty = totalCatalogCount === 0;

  return (
    <div className="space-y-6 relative">
      {/* Filter Toolbar */}
      {setPriceTier && setMinRating && onReset && !isStoreEmpty && (
        <div className="bg-white/85 backdrop-blur-xl border border-slate-200/80 rounded-2xl p-3.5 lg:p-5 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full xl:w-auto">
            <div className="space-y-1.5 w-full sm:w-auto">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Price ({currency.code})</p>
              <div className="flex bg-slate-100/80 p-1 rounded-xl border border-slate-100 overflow-x-auto no-scrollbar">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'under100k', label: `< ${formatPrice(100000)}` },
                  { id: '100k-500k', label: `${formatPrice(100000)} - ${formatPrice(500000)}` },
                  { id: 'over500k', label: `${formatPrice(500000)}+` }
                ].map(tier => (
                  <button
                    key={tier.id}
                    onClick={() => setPriceTier(tier.id)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] md:text-[11px] font-bold transition-all whitespace-nowrap ${
                      priceTier === tier.id
                        ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 w-full sm:w-auto">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Min. Rating</p>
              <div className="flex bg-slate-100/80 p-1 rounded-xl border border-slate-100">
                {[0, 4, 4.5].map(rating => (
                  <button
                    key={rating}
                    onClick={() => setMinRating(rating)}
                    className={`px-3.5 py-1.5 rounded-lg text-[10px] md:text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                      minRating === rating
                        ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {rating === 0 ? 'Any' : (
                      <>
                        {rating}+ <Star size={11} fill="currentColor" className="text-amber-500" />
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between xl:justify-end gap-2.5 w-full xl:w-auto pt-3 xl:pt-0 border-t xl:border-t-0 border-slate-100">
            {setInStockOnly && (
              <button
                onClick={() => setInStockOnly(!inStockOnly)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition-all ${
                  inStockOnly
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className={`w-3.5 h-3.5 rounded flex items-center justify-center ${inStockOnly ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300'}`}>
                  {inStockOnly && <Check size={10} />}
                </span>
                In Stock Only
              </button>
            )}

            {setSortBy && (
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                <ArrowUpDown size={13} className="text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort products"
                  className="bg-transparent text-[11px] font-bold text-slate-700 outline-none cursor-pointer"
                >
                  <option value="newest">Newest First</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </div>
            )}

            <div className="text-left xl:text-right px-1">
              <p className="text-xs font-black text-slate-900">{products.length} {products.length === 1 ? 'Item' : 'Items'}</p>
            </div>
            <button
              onClick={onReset}
              className="text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:text-indigo-800 transition-colors bg-indigo-50 px-3 py-1.5 rounded-xl"
            >
              Reset
            </button>
          </div>
        </div>
      )}

      {/* Compact Walmart/Amazon Style Grid */}
      {products.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
          {products.map((product) => {
            const outOfStock = product.stock <= 0;
            const lowStock = product.stock > 0 && product.stock <= 5;
            const isHot = Boolean(product.isHot || hotProductIds?.has(product.id));
            const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
            const discountPct = hasDiscount
              ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100)
              : 0;
            const whatsappMsg = encodeURIComponent(
              `Hello Nexota, I want to buy "${product.name}" (${formatPrice(product.price)}). Is it available?`
            );

            return (
              <div
                key={product.id}
                className="group relative bg-white rounded-2xl overflow-hidden border border-slate-200/80 hover:border-indigo-300 transition-all duration-150 hover:shadow-lg flex flex-col justify-between"
              >
                <div>
                  {/* Compact Image Area */}
                  <div
                    className="relative h-36 sm:h-44 overflow-hidden bg-slate-50 cursor-pointer"
                    onClick={() => (onProductClick || onQuickView)(product)}
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />

                    {/* Top Left Compact Badges */}
                    <div className="absolute top-2 left-2 z-10 flex flex-col gap-1">
                      {outOfStock ? (
                        <span className="bg-red-600 text-white text-[9px] font-black px-2 py-0.5 rounded-md uppercase shadow">
                          Out of Stock
                        </span>
                      ) : isHot ? (
                        <span className="bg-rose-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase shadow inline-flex items-center gap-0.5 w-fit">
                          <Flame size={10} /> Hot
                        </span>
                      ) : product.isNew ? (
                        <span className="bg-slate-900/90 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase shadow w-fit">
                          New
                        </span>
                      ) : null}

                      {discountPct > 0 && !outOfStock && (
                        <span className="bg-yellow-300 text-slate-950 text-[9px] font-black px-2 py-0.5 rounded-md w-fit shadow-sm">
                          -{discountPct}%
                        </span>
                      )}
                    </div>

                    {/* Top Right Wishlist Icon */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWishlist(product);
                      }}
                      aria-label="Toggle Wishlist"
                      className={`absolute top-2 right-2 z-10 w-8 h-8 rounded-full flex items-center justify-center shadow transition-all ${
                        isInWishlist(product.id)
                          ? 'bg-pink-500 text-white'
                          : 'bg-white/90 text-slate-400 hover:text-pink-500'
                      }`}
                    >
                      <Heart size={15} fill={isInWishlist(product.id) ? 'currentColor' : 'none'} />
                    </button>

                    {product.images && product.images.length > 1 && (
                      <span className="absolute bottom-1.5 right-1.5 bg-slate-900/75 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md">
                        {product.images.length} photos
                      </span>
                    )}
                    {lowStock && (
                      <span className="absolute bottom-1.5 left-1.5 bg-amber-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-md">
                        {product.stock} left
                      </span>
                    )}
                  </div>

                  {/* Compact Info Block */}
                  <div className="p-2.5 sm:p-3.5 pb-1.5 space-y-1">
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <div className="flex items-center gap-0.5 text-amber-500 font-bold">
                        <Star size={11} fill="currentColor" />
                        <span className="text-slate-700 font-bold">{(product.rating || 5.0).toFixed(1)}</span>
                      </div>
                      <span className="text-slate-400 font-semibold truncate">{product.category}</span>
                    </div>

                    <h3
                      className="text-xs sm:text-sm font-bold text-slate-900 leading-snug line-clamp-2 min-h-[2.4em] group-hover:text-indigo-600 transition-colors cursor-pointer"
                      onClick={() => (onProductClick || onQuickView)(product)}
                    >
                      {product.name}
                    </h3>

                    <div className="flex items-baseline gap-1.5 flex-wrap pt-0.5">
                      <span className="text-sm sm:text-base font-black text-slate-900">
                        {formatPrice(product.price)}
                      </span>
                      {hasDiscount && (
                        <span className="text-[10px] sm:text-[11px] text-slate-400 line-through">
                          {formatPrice(product.originalPrice!)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-semibold">
                      <Truck size={11} />
                      <span>Cash on Delivery</span>
                    </div>
                  </div>
                </div>

                {/* Compact Walmart/Amazon Action Row */}
                <div className="p-2.5 sm:p-3.5 pt-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={() => !outOfStock && onAddToCart(product)}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white h-8 sm:h-9 rounded-full flex items-center justify-center gap-1.5 font-bold text-[11px] sm:text-xs transition-colors active:scale-[0.98]"
                  >
                    <ShoppingCart size={13} />
                    <span>{outOfStock ? 'Sold Out' : 'Add to Cart'}</span>
                  </button>
                  <a
                    href={`https://wa.me/${SELLER_CONTACT.whatsappNumber}?text=${whatsappMsg}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    title="Order via WhatsApp"
                    aria-label="Order via WhatsApp"
                    className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-full bg-emerald-50 hover:bg-emerald-600 text-emerald-600 hover:text-white flex items-center justify-center transition-colors border border-emerald-200/60"
                  >
                    <MessageCircle size={14} />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      ) : isStoreEmpty ? (
        <div className="py-20 px-6 text-center bg-white rounded-3xl border border-dashed border-slate-200 animate-fade-in">
          <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <ShieldCheck size={32} className="text-indigo-600" />
          </div>
          <h3 className="text-xl md:text-2xl font-black text-slate-900 mb-2 uppercase italic">
            Catalog Ready for Admin Inventory
          </h3>
          <p className="text-slate-500 max-w-lg mx-auto mb-6 text-sm font-medium leading-relaxed">
            No products are currently listed. Only products added by the store administrator appear here. Need something specific right now? Talk to the seller directly.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {isAdmin && onOpenAdmin && (
              <button
                onClick={onOpenAdmin}
                className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black uppercase text-xs tracking-widest hover:bg-indigo-700 transition-all shadow-lg"
              >
                Open Admin Inventory to Add Products
              </button>
            )}
            <a
              href={`https://wa.me/${SELLER_CONTACT.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-black uppercase text-xs tracking-widest hover:bg-emerald-700 transition-all flex items-center gap-2"
            >
              <MessageCircle size={15} /> WhatsApp {SELLER_CONTACT.phoneRaw}
            </a>
            <a
              href={`tel:${SELLER_CONTACT.phoneRaw}`}
              className="bg-slate-900 text-white px-6 py-3 rounded-xl font-black uppercase text-xs tracking-widest hover:bg-slate-800 transition-all flex items-center gap-2"
            >
              <Phone size={15} /> Call Seller
            </a>
          </div>
        </div>
      ) : (
        <div className="py-20 text-center bg-white rounded-3xl border border-dashed border-slate-200 animate-fade-in">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={28} className="text-slate-300" />
          </div>
          <h3 className="text-xl font-black text-slate-900 mb-2">No matching products</h3>
          <p className="text-slate-400 mb-6 text-sm font-medium">No products match your current search or filters.</p>
          {onReset && (
            <button onClick={onReset} className="bg-slate-900 text-white px-7 py-3 rounded-xl font-black uppercase text-xs tracking-widest hover:bg-indigo-600 transition-all">
              Reset Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductGrid;
