import React, { useState, useEffect, useCallback, useMemo, useRef, lazy, Suspense } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import ProductGrid, { SortOption } from './components/ProductGrid';
import Sidebar from './components/Sidebar';
import MobileNavbar from './components/MobileNavbar';
import MobileSidebar from './components/MobileSidebar';
import WishlistPage from './components/WishlistPage';
import ProductPage from './components/ProductPage';
import SettingsPage from './components/SettingsPage';
import AccountPage from './components/AccountPage';

// Lazy load heavy or secondary components
const AdminPanel = lazy(() => import('./components/AdminPanel'));
const ArtSector = lazy(() => import('./components/ArtSector'));
const OrderTrackerPage = lazy(() => import('./components/OrderTrackerPage'));
const StaticPage = lazy(() => import('./components/StaticPage'));
const CartModal = lazy(() => import('./components/CartModal'));
const LoginModal = lazy(() => import('./components/LoginModal'));
const Footer = lazy(() => import('./components/Footer'));
const CartToast = lazy(() => import('./components/CartToast'));
const SellerContactWidget = lazy(() => import('./components/SellerContactWidget'));
import HotPromotionsAndProducts, { getSystemHotProducts } from './components/HotPromotionsAndProducts';

import { Product, CartItem, User, PromotionCard } from './types';
import {
  onAuthStateChanged,
  signOut,
  getUserProfile,
  listenToProducts,
  getLocalCachedProducts,
  listenToPromotions,
  getLocalCachedPromotions,
  isAdminEmail,
} from './services/firebase';
import { SELLER_CONTACT } from './constants';
import { useCurrency } from './src/context/CurrencyContext';
import { Zap, Search, Lock } from 'lucide-react';

const App: React.FC = () => {
  const { formatPrice } = useCurrency();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [priceTier, setPriceTier] = useState<string>('all');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('nexota_recently_viewed');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [pendingProductId, setPendingProductId] = useState<string | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('product');
    } catch {
      return null;
    }
  });
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [currentView, setCurrentView] = useState<string>('home');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [cartPulse, setCartPulse] = useState(false);
  const [addedToCartToast, setAddedToCartToast] = useState({ name: '', show: false });
  const [products, setProducts] = useState<Product[]>(() => getLocalCachedProducts());
  const [promotions, setPromotions] = useState<PromotionCard[]>(() => getLocalCachedPromotions());
  const [user, setUser] = useState<User>({
    id: '',
    email: '',
    name: 'Guest',
    isLoggedIn: false,
    role: 'customer',
  });

  const isHydratedRef = useRef(false);

  const categories = useMemo(() => ['All', ...new Set(products.map(p => p.category))], [products]);
  const hotProductIds = useMemo(
    () => new Set(getSystemHotProducts(products).map(p => p.id)),
    [products]
  );
  const isAdmin = useMemo(
    () => user.isLoggedIn && (isAdminEmail(user.email) || user.role === 'admin'),
    [user]
  );

  useEffect(() => {
    // Real-time listener for admin-only products and hot promotions in Firebase
    const unsubscribeProducts = listenToProducts((liveProducts) => {
      setProducts(liveProducts || []);
    });
    const unsubscribePromotions = listenToPromotions((livePromos) => {
      setPromotions(livePromos || []);
    });

    const unsubscribeAuth = onAuthStateChanged((profile) => {
      if (profile) {
        setUser(profile);
      } else {
        setUser({ id: '', email: '', name: 'Guest', isLoggedIn: false, role: 'customer' });
      }
    });

    return () => {
      unsubscribeAuth();
      unsubscribeProducts();
      unsubscribePromotions();
    };
  }, []);

  // Keep selectedProduct in sync with live Firebase product updates
  useEffect(() => {
    if (selectedProduct) {
      const updated = products.find(p => p.id === selectedProduct.id);
      if (updated) {
        setSelectedProduct(updated);
      }
    }
  }, [products, selectedProduct?.id]);

  // Hydrate cart, wishlist & URL search query from storage/URL once on mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qParam = params.get('q');
      if (qParam) setSearchQuery(qParam);
    } catch {
      // Ignore URL parse error
    }

    try {
      const savedWishlist = localStorage.getItem('wishlist');
      if (savedWishlist) setWishlist(JSON.parse(savedWishlist));
      const savedCart = localStorage.getItem('cart');
      if (savedCart) setCart(JSON.parse(savedCart));
    } catch (e) {
      console.warn('Hydration failed', e);
    } finally {
      isHydratedRef.current = true;
    }
  }, []);

  // Open deep-linked product once products finish loading
  useEffect(() => {
    if (!pendingProductId || products.length === 0) return;
    const match = products.find(p => p.id === pendingProductId);
    if (match) {
      setSelectedProduct(match);
      setCurrentView('product');
      setPendingProductId(null);
    }
  }, [pendingProductId, products]);

  // Always persist cart & wishlist safely (including when emptied)
  useEffect(() => {
    if (!isHydratedRef.current) return;
    try {
      localStorage.setItem('wishlist', JSON.stringify(wishlist));
    } catch {
      // Ignore storage restriction
    }
  }, [wishlist]);

  useEffect(() => {
    if (!isHydratedRef.current) return;
    try {
      localStorage.setItem('cart', JSON.stringify(cart));
    } catch {
      // Ignore storage restriction
    }
  }, [cart]);

  const refreshUserData = async () => {
    if (user.id) {
      const profile = await getUserProfile(user.id);
      if (profile) setUser({ ...profile, isLoggedIn: true });
    }
  };

  const filteredProducts = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    const list = products.filter(p => {
      const matchesSearch =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        (p.sku && p.sku.toLowerCase().includes(query));
      const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
      let matchesPrice = true;
      if (priceTier === 'under100k') matchesPrice = p.price < 100000;
      else if (priceTier === '100k-500k') matchesPrice = p.price >= 100000 && p.price <= 500000;
      else if (priceTier === 'over500k') matchesPrice = p.price > 500000;
      const matchesStock = !inStockOnly || p.stock > 0;
      return matchesSearch && matchesCategory && matchesPrice && matchesStock && p.rating >= minRating;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else {
      sorted.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }
    return sorted;
  }, [products, searchQuery, activeCategory, priceTier, minRating, inStockOnly, sortBy]);

  const recentlyViewedProducts = useMemo(() => {
    return recentlyViewedIds
      .map(id => products.find(p => p.id === id))
      .filter((p): p is Product => Boolean(p))
      .slice(0, 8);
  }, [recentlyViewedIds, products]);

  const addToCart = useCallback((product: Product) => {
    if (product.stock <= 0) return;
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item =>
          item.id === product.id ? { ...item, quantity: Math.min(product.stock, item.quantity + 1) } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setAddedToCartToast({ name: product.name, show: true });
    setCartPulse(true);
    setTimeout(() => setAddedToCartToast(p => ({ ...p, show: false })), 3000);
    setTimeout(() => setCartPulse(false), 500);
  }, []);

  const toggleWishlist = useCallback((product: Product) => {
    setWishlist(prev =>
      prev.some(w => w.id === product.id) ? prev.filter(w => w.id !== product.id) : [...prev, product]
    );
  }, []);

  const handleNavigation = (view: string) => {
    if (view !== 'product') {
      try {
        if (window.location.search.includes('product=')) {
          window.history.replaceState({}, '', window.location.pathname);
        }
      } catch {
        // Ignore history restrictions
      }
    }

    if (categories.includes(view)) {
      setActiveCategory(view);
      setCurrentView('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setIsSearchOpen(false);
      return;
    }

    const productMatch = products.find(p => p.name.toLowerCase().replace(/ /g, '-') === view);
    if (productMatch) {
      openProductPage(productMatch);
      return;
    }

    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setIsSearchOpen(false);
  };

  const openProductPage = (product: Product) => {
    setSelectedProduct(product);
    setRecentlyViewedIds(prev => {
      const next = [product.id, ...prev.filter(id => id !== product.id)].slice(0, 8);
      try {
        localStorage.setItem('nexota_recently_viewed', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    try {
      window.history.replaceState({}, '', `${window.location.pathname}?product=${encodeURIComponent(product.id)}`);
    } catch {
      // Ignore history restrictions
    }
    setCurrentView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setIsSearchOpen(false);
  };

  const handleBack = () => {
    handleNavigation('home');
  };

  useEffect(() => {
    const viewTitles: Record<string, string> = {
      home: 'Nexota Store | Online Electronics & Tech Store in Uganda',
      wishlist: 'My Wishlist | Nexota Store',
      account: 'My Account | Nexota Store',
      admin: 'Admin Inventory & Cloud Backup | Nexota Store',
      art: 'Digital Art Gallery | Nexota Store',
      'track-order': 'Track Your COD Order | Nexota Store',
      settings: 'Settings | Nexota Store',
    };

    const viewDescriptions: Record<string, string> = {
      home: `Shop verified electronics and gadgets at Nexota Store Uganda. Cash on Delivery nationwide. Call/WhatsApp ${SELLER_CONTACT.phoneRaw} or email ${SELLER_CONTACT.email}.`,
      wishlist: 'View and manage your saved items at Nexota Store.',
      account: 'Manage your Nexota profile and Cash on Delivery order history.',
      admin: 'Admin inventory management, stock control, and cloud disaster recovery backups.',
      art: 'Browse curated digital art and prints added by the Nexota admin.',
      'track-order': 'Track your Nexota Store Uganda Cash on Delivery order status using your NX tracking code or phone number.',
      settings: 'Configure your currency and delivery preferences at Nexota Store.',
    };

    if (currentView !== 'product') {
      document.title = viewTitles[currentView] || 'Nexota Store | Uganda Tech & Gear';
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute(
          'content',
          viewDescriptions[currentView] ||
            `Nexota Store Uganda — Cash on Delivery & direct seller support at ${SELLER_CONTACT.phoneRaw}.`
        );
      }
    }
  }, [currentView]);

  const totalCartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const totalCartPrice = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] overflow-x-hidden">
      <Suspense fallback={<div className="fixed top-0 left-0 w-full h-0.5 bg-indigo-600/50 z-[1000]" />}>
        <div className="flex flex-grow w-full overflow-x-hidden">
          <Sidebar
            currentView={currentView}
            onNavigate={handleNavigation}
            user={user}
            isAdmin={isAdmin}
            wishlistCount={wishlist.length}
            onLogout={() => {
              signOut();
              handleNavigation('home');
            }}
            onOpenLogin={() => setIsLoginOpen(true)}
            isOpen={isDesktopSidebarOpen}
            onClose={() => setIsDesktopSidebarOpen(false)}
          />
          <div className="flex-grow flex flex-col min-w-0 pt-[96px]">
            <Header
              currentView={currentView}
              products={products}
              cartCount={totalCartCount}
              wishlistCount={wishlist.length}
              onOpenCart={() => setIsCartOpen(true)}
              onOpenWishlist={() => handleNavigation('wishlist')}
              onOpenLogin={() => setIsLoginOpen(true)}
              onOpenAdmin={() => handleNavigation('admin')}
              onGoHome={() => handleNavigation('home')}
              onBack={handleBack}
              onOpenAccount={() => handleNavigation('account')}
              onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
              isDesktopSidebarOpen={isDesktopSidebarOpen}
              onOpenDesktopSidebar={() => setIsDesktopSidebarOpen(true)}
              user={user}
              isAdmin={isAdmin}
              onLogout={() => {
                signOut();
                handleNavigation('home');
              }}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              isCartPulsing={cartPulse}
              onSelectProduct={openProductPage}
            />

            <main className="flex-grow pb-20 md:pb-0 w-full">
              {currentView === 'home' && (
                <>
                  <Hero
                    products={products}
                    onShopNow={() =>
                      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })
                    }
                    onSelectProduct={openProductPage}
                  />

                  <HotPromotionsAndProducts
                    promotions={promotions}
                    products={products}
                    onSelectProduct={openProductPage}
                    onAddToCart={addToCart}
                    onFilterCategory={(cat) => setActiveCategory(cat)}
                    onShopNow={() =>
                      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })
                    }
                  />

                  <div id="products" className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-6 gap-4">
                      <div>
                        <p className="text-[11px] font-bold text-indigo-600 uppercase tracking-widest mb-1">
                          Cash on Delivery • UGX Pricing
                        </p>
                        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                          Shop Products
                        </h2>
                      </div>
                      {categories.length > 1 && (
                        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 w-full lg:w-auto">
                          {categories.map(cat => (
                            <button
                              key={cat}
                              onClick={() => setActiveCategory(cat)}
                              className={`px-5 sm:px-6 py-2 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                                activeCategory === cat
                                  ? 'bg-slate-900 text-white shadow-xl'
                                  : 'bg-white text-slate-400 border border-slate-100 hover:border-slate-300'
                              }`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <ProductGrid
                      products={filteredProducts}
                      totalCatalogCount={products.length}
                      hotProductIds={hotProductIds}
                      isAdmin={isAdmin}
                      onOpenAdmin={() => handleNavigation('admin')}
                      onAddToCart={addToCart}
                      onToggleWishlist={toggleWishlist}
                      wishlist={wishlist}
                      onQuickView={openProductPage}
                      onProductClick={openProductPage}
                      priceTier={priceTier}
                      setPriceTier={setPriceTier}
                      minRating={minRating}
                      setMinRating={setMinRating}
                      sortBy={sortBy}
                      setSortBy={setSortBy}
                      inStockOnly={inStockOnly}
                      setInStockOnly={setInStockOnly}
                      onReset={() => {
                        setSearchQuery('');
                        setActiveCategory('All');
                        setPriceTier('all');
                        setMinRating(0);
                        setSortBy('newest');
                        setInStockOnly(false);
                      }}
                    />

                    {/* Recently Viewed Shelf */}
                    {recentlyViewedProducts.length > 0 && (
                      <section className="mt-14 pt-10 border-t border-slate-100">
                        <div className="flex items-center justify-between mb-6">
                          <div>
                            <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-1">
                              Continue Browsing
                            </p>
                            <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                              Recently Viewed
                            </h3>
                          </div>
                        </div>
                        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
                          {recentlyViewedProducts.map(item => (
                            <button
                              key={item.id}
                              onClick={() => openProductPage(item)}
                              className="w-48 sm:w-56 shrink-0 bg-white border border-slate-100 hover:border-indigo-200 rounded-[24px] p-3 text-left shadow-sm hover:shadow-md transition-all group"
                            >
                              <div className="aspect-square rounded-2xl overflow-hidden bg-slate-50 mb-3">
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              </div>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">
                                {item.category}
                              </p>
                              <p className="text-sm font-bold text-slate-900 truncate mt-0.5">{item.name}</p>
                              <p className="text-sm font-black text-indigo-600 mt-1">{formatPrice(item.price)}</p>
                            </button>
                          ))}
                        </div>
                      </section>
                    )}
                  </div>
                </>
              )}

              {currentView === 'product' && selectedProduct && (
                <ProductPage
                  product={selectedProduct}
                  allProducts={products}
                  onSelectProduct={openProductPage}
                  onAddToCart={addToCart}
                  onToggleWishlist={toggleWishlist}
                  wishlist={wishlist}
                  onBack={handleBack}
                />
              )}

              {currentView === 'wishlist' && (
                <WishlistPage
                  products={wishlist}
                  onAddToCart={addToCart}
                  onToggleWishlist={toggleWishlist}
                  onQuickView={openProductPage}
                  onGoHome={handleBack}
                />
              )}

              {currentView === 'settings' && <SettingsPage onBack={handleBack} />}

              {currentView === 'account' && (
                <AccountPage
                  user={user}
                  isAdmin={isAdmin}
                  onNavigate={handleNavigation}
                  onLogout={() => {
                    signOut();
                    handleNavigation('home');
                  }}
                  onRefreshUser={refreshUserData}
                  onOpenLogin={() => setIsLoginOpen(true)}
                />
              )}

              {currentView === 'admin' &&
                (isAdmin ? (
                  <AdminPanel products={products} promotions={promotions} adminEmail={user.email} onClose={handleBack} />
                ) : (
                  <div className="max-w-xl mx-auto my-20 p-10 bg-white rounded-[36px] border border-slate-100 shadow-sm text-center">
                    <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                      <Lock size={28} />
                    </div>
                    <h2 className="text-2xl font-black text-slate-900 mb-3">Admin Access Required</h2>
                    <p className="text-slate-500 text-sm mb-8">
                      Only authorized store administrators can add or manage inventory and cloud backups.
                    </p>
                    <div className="flex flex-wrap justify-center gap-3">
                      <button
                        onClick={() => setIsLoginOpen(true)}
                        className="px-6 py-3.5 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-colors"
                      >
                        Sign In as Admin
                      </button>
                      <button
                        onClick={handleBack}
                        className="px-6 py-3.5 bg-slate-100 text-slate-700 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-colors"
                      >
                        Return to Store
                      </button>
                    </div>
                  </div>
                ))}

              {currentView === 'art' && (
                <ArtSector
                  products={products}
                  isAdmin={isAdmin}
                  onOpenAdmin={() => handleNavigation('admin')}
                  onAddToCart={addToCart}
                  onClose={handleBack}
                />
              )}

              {currentView === 'track-order' && (
                <OrderTrackerPage user={user} onBack={handleBack} />
              )}

              {![
                'home',
                'product',
                'wishlist',
                'settings',
                'account',
                'admin',
                'art',
                'track-order',
              ].includes(currentView) && (
                <StaticPage
                  title={currentView
                    .split('-')
                    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                    .join(' ')}
                  onBack={handleBack}
                  user={user}
                />
              )}
            </main>
            <Footer onNavigate={handleNavigation} categories={categories} />
          </div>
        </div>

        <MobileNavbar
          currentView={currentView}
          onNavigate={handleNavigation}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenSearch={() => {
            handleNavigation('home');
            setIsSearchOpen(true);
          }}
          onOpenMenu={() => setIsMobileSidebarOpen(true)}
          cartCount={totalCartCount}
        />

        <MobileSidebar
          isOpen={isMobileSidebarOpen}
          onClose={() => setIsMobileSidebarOpen(false)}
          currentView={currentView}
          user={user}
          isAdmin={isAdmin}
          wishlistCount={wishlist.length}
          onLogout={() => {
            signOut();
            handleNavigation('home');
          }}
          onOpenLogin={() => setIsLoginOpen(true)}
          onNavigate={handleNavigation}
          categories={categories}
        />

        {isSearchOpen && (
          <div className="fixed inset-0 z-[250] bg-white animate-fade-in flex flex-col">
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center gap-4">
                <div className="flex-grow flex items-center bg-slate-100 rounded-2xl px-4 py-3">
                  <Search size={20} className="text-slate-400 mr-3" />
                  <input
                    autoFocus
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Nexota inventory..."
                    className="bg-transparent border-none outline-none w-full text-slate-900 font-bold"
                  />
                </div>
                <button
                  onClick={() => setIsSearchOpen(false)}
                  className="text-xs font-black uppercase tracking-widest text-slate-400"
                >
                  Cancel
                </button>
              </div>
            </div>

            <div className="flex-grow overflow-y-auto p-6">
              {searchQuery.trim().length < 2 ? (
                <div className="space-y-10">
                  {categories.filter(c => c !== 'All').length > 0 && (
                    <div>
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                        <Zap size={14} className="text-indigo-500" /> Categories
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {categories
                          .filter(c => c !== 'All')
                          .map(cat => (
                            <button
                              key={cat}
                              onClick={() => {
                                setActiveCategory(cat);
                                setSearchQuery('');
                                setIsSearchOpen(false);
                              }}
                              className="px-5 py-3 bg-slate-50 text-slate-600 rounded-2xl text-xs font-bold transition-all active:scale-95"
                            >
                              {cat}
                            </button>
                          ))}
                      </div>
                    </div>
                  )}

                  {products.length > 0 ? (
                    <div>
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">
                        Featured Store Items
                      </h4>
                      <div className="grid grid-cols-1 gap-4">
                        {products.slice(0, 4).map(p => (
                          <button
                            key={p.id}
                            onClick={() => openProductPage(p)}
                            className="flex items-center gap-4 p-4 bg-slate-50 rounded-[32px] text-left active:scale-[0.98] transition-all"
                          >
                            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white shrink-0">
                              <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                            </div>
                            <div>
                              <p className="text-sm font-black text-slate-900 leading-tight">{p.name}</p>
                              <p className="text-[10px] text-indigo-600 font-black uppercase tracking-widest mt-1">
                                {formatPrice(p.price)}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="py-12 text-center text-slate-400 text-sm">
                      No products added by admin yet. Call {SELLER_CONTACT.phoneRaw} to inquire directly.
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-8">
                  {products.filter(
                    p =>
                      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      p.category.toLowerCase().includes(searchQuery.toLowerCase())
                  ).length > 0 ? (
                    <div className="grid grid-cols-1 gap-4">
                      {products
                        .filter(
                          p =>
                            p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            p.category.toLowerCase().includes(searchQuery.toLowerCase())
                        )
                        .map(p => (
                          <button
                            key={p.id}
                            onClick={() => openProductPage(p)}
                            className="flex items-center gap-4 p-4 bg-slate-50 rounded-[32px] text-left active:scale-[0.98] transition-all"
                          >
                            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white shrink-0">
                              <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-black text-slate-900 leading-tight truncate">{p.name}</p>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                                {p.category}
                              </p>
                            </div>
                            <div className="ml-auto text-sm font-black text-indigo-600 shrink-0">
                              {formatPrice(p.price)}
                            </div>
                          </button>
                        ))}
                    </div>
                  ) : (
                    <div className="py-20 text-center">
                      <p className="text-slate-400 font-medium italic">
                        No results found for &quot;{searchQuery}&quot;
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-6 border-t border-slate-100">
              <button
                onClick={() => setIsSearchOpen(false)}
                className="w-full bg-slate-900 text-white h-14 rounded-2xl font-black uppercase text-[11px] tracking-widest"
              >
                View All Results
              </button>
            </div>
          </div>
        )}

        <CartToast
          name={addedToCartToast.name}
          show={addedToCartToast.show}
          onOpenCart={() => setIsCartOpen(true)}
        />
        <SellerContactWidget />
        <CartModal
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          items={cart}
          total={totalCartPrice}
          onUpdateQuantity={(id, d) =>
            setCart(prev =>
              prev.map(item =>
                item.id === id
                  ? { ...item, quantity: Math.max(1, Math.min(item.stock, item.quantity + d)) }
                  : item
              )
            )
          }
          onRemove={(id) => setCart(prev => prev.filter(i => i.id !== id))}
          user={user}
          onClearCart={() => setCart([])}
        />
        <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
      </Suspense>
    </div>
  );
};

export default App;