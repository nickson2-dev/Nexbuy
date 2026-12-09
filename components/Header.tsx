import React, { useState, useRef, useEffect } from 'react';
import { Search, ShoppingCart, Heart, LogOut, User as UserIcon, ArrowLeft, UserCircle, ShieldCheck, ChevronDown, Package, Globe, Menu, Phone, Mail } from 'lucide-react';
import { User, Product } from '../types';
import Logo from './Logo';
import { useCurrency, CURRENCIES, CurrencyCode } from '../src/context/CurrencyContext';
import { SELLER_CONTACT } from '../constants';

interface HeaderProps {
  currentView: string;
  products: Product[];
  cartCount: number;
  wishlistCount: number;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenLogin: () => void;
  onOpenAdmin: () => void;
  onGoHome: () => void;
  onBack?: () => void;
  onOpenAccount: () => void;
  onOpenMobileSidebar: () => void;
  isDesktopSidebarOpen?: boolean;
  onOpenDesktopSidebar?: () => void;
  user: User;
  isAdmin: boolean;
  onLogout: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  isCartPulsing?: boolean;
  onSelectProduct: (product: Product) => void;
}

const Header: React.FC<HeaderProps> = ({
  currentView,
  products,
  cartCount,
  wishlistCount,
  onOpenCart,
  onOpenWishlist,
  onOpenLogin,
  onOpenAdmin,
  onGoHome,
  onBack,
  onOpenAccount,
  onOpenMobileSidebar,
  isDesktopSidebarOpen = true,
  onOpenDesktopSidebar,
  user,
  isAdmin,
  onLogout,
  searchQuery,
  setSearchQuery,
  isCartPulsing = false,
  onSelectProduct,
}) => {
  const { currency, setCurrency, formatPrice } = useCurrency();
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showUserPanel, setShowUserPanel] = useState(false);
  const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const userPanelRef = useRef<HTMLDivElement>(null);
  const currencyRef = useRef<HTMLDivElement>(null);

  const categories: string[] = Array.from(new Set(products.map(p => p.category)));

  const productSuggestions = searchQuery.trim().length >= 2
    ? products.filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 5)
    : [];

  const categorySuggestions = searchQuery.trim().length >= 2
    ? categories.filter(c =>
        c.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 3)
    : [];

  const trendingProducts = products.slice(0, 4);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
      if (userPanelRef.current && !userPanelRef.current.contains(event.target as Node)) {
        setShowUserPanel(false);
      }
      if (currencyRef.current && !currencyRef.current.contains(event.target as Node)) {
        setShowCurrencyDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className={`fixed top-0 right-0 left-0 ${isDesktopSidebarOpen ? 'md:left-20 lg:left-64' : 'md:left-0'} z-[150] transition-all duration-200`}>
      {/* Direct Seller Contact & COD Top Bar */}
      <div className="h-8 bg-slate-900 text-white flex items-center justify-between px-4 lg:px-8 border-b border-white/5 text-[10px] font-bold tracking-wider">
        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar whitespace-nowrap">
          <span className="flex items-center gap-1.5 text-emerald-400 uppercase font-black">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
            Cash on Delivery Available
          </span>
          <span className="text-slate-600 hidden sm:inline">|</span>
          <a href={`tel:${SELLER_CONTACT.phoneRaw}`} className="flex items-center gap-1.5 text-slate-200 hover:text-emerald-400 transition-colors">
            <Phone size={11} className="text-emerald-400" />
            {SELLER_CONTACT.phoneRaw}
          </a>
          <span className="text-slate-600 hidden md:inline">|</span>
          <a href={`mailto:${SELLER_CONTACT.email}`} className="hidden md:flex items-center gap-1.5 text-slate-200 hover:text-indigo-400 transition-colors">
            <Mail size={11} className="text-indigo-400" />
            {SELLER_CONTACT.email}
          </a>
        </div>
        <span className="hidden lg:inline text-[9px] font-black uppercase tracking-widest text-slate-400">
          {SELLER_CONTACT.location}
        </span>
      </div>

      <div className="bg-white/95 backdrop-blur-xl border-b border-slate-200/80">
        <div className="max-w-[1600px] mx-auto flex items-center h-16 px-4 lg:px-8 justify-between gap-4 lg:gap-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenMobileSidebar}
              className="md:hidden p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-all active:scale-90 flex items-center justify-center"
              aria-label="Open Menu"
            >
              <Menu size={20} />
            </button>
            {!isDesktopSidebarOpen && onOpenDesktopSidebar && (
              <button
                type="button"
                onClick={onOpenDesktopSidebar}
                className="hidden md:flex p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-all active:scale-90 items-center justify-center"
                aria-label="Open Sidebar"
                title="Open Sidebar"
              >
                <Menu size={20} />
              </button>
            )}
            {currentView !== 'home' && (
              <button
                onClick={onBack || onGoHome}
                className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-all active:scale-90 flex items-center justify-center"
                aria-label="Go Back"
              >
                <ArrowLeft size={20} />
              </button>
            )}
            <div onClick={onGoHome} className={`cursor-pointer shrink-0 ${isAdmin ? 'nexus-pulse rounded-full' : ''}`}>
              <Logo showText={false} />
            </div>
          </div>

          <div className="flex-grow max-w-[600px] hidden md:flex items-center gap-4 relative" ref={searchRef}>
            <div className="flex-grow flex items-center bg-slate-100/70 border border-slate-200 rounded-2xl px-4 py-2.5 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:bg-white focus-within:border-white transition-all shadow-sm">
              <Search size={18} className="text-slate-400 mr-3" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Search Nexota catalog..."
                className="flex-grow bg-transparent text-sm text-slate-900 font-medium outline-none placeholder:text-slate-400"
              />
            </div>

            <div className="relative" ref={currencyRef}>
              <button
                onClick={() => setShowCurrencyDropdown(!showCurrencyDropdown)}
                className="flex items-center gap-2 px-4 py-2.5 bg-slate-100/70 border border-slate-200 rounded-2xl hover:bg-white hover:border-slate-300 transition-all text-xs font-black uppercase tracking-widest text-slate-600"
              >
                <Globe size={14} className="text-indigo-500" />
                {currency.code}
                <ChevronDown size={12} className={`transition-transform ${showCurrencyDropdown ? 'rotate-180' : ''}`} />
              </button>

              {showCurrencyDropdown && (
                <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden animate-slide-up z-[210]">
                  <div className="p-2">
                    {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                      <button
                        key={code}
                        onClick={() => {
                          setCurrency(code);
                          setShowCurrencyDropdown(false);
                        }}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-colors text-xs font-bold ${
                          currency.code === code ? 'bg-indigo-50 text-indigo-600' : 'hover:bg-slate-50 text-slate-600'
                        }`}
                      >
                        <div className="flex flex-col items-start leading-none">
                          <span className="uppercase tracking-widest mb-1">{code}</span>
                          <span className="text-[9px] text-slate-400 font-medium">{CURRENCIES[code].label}</span>
                        </div>
                        <span className="text-lg">{CURRENCIES[code].symbol}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {showSuggestions && products.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-slide-up z-[200] max-h-[80vh] overflow-y-auto">
                {searchQuery.trim().length < 2 ? (
                  <div className="p-6 space-y-6">
                    <div>
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Available Now</h4>
                      <div className="grid grid-cols-1 gap-2">
                        {trendingProducts.map(p => (
                          <button
                            key={p.id}
                            onClick={() => {
                              setShowSuggestions(false);
                              onSelectProduct(p);
                            }}
                            className="flex items-center gap-4 p-3 hover:bg-slate-50 rounded-2xl transition-all text-left group"
                          >
                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                              <img src={p.image} alt={p.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900 leading-tight">{p.name}</p>
                              <p className="text-[10px] text-indigo-600 font-black uppercase tracking-widest mt-0.5">{formatPrice(p.price)}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-2">
                    {categorySuggestions.length > 0 && (
                      <div className="mb-2">
                        <h4 className="px-4 py-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">Categories</h4>
                        {categorySuggestions.map(cat => (
                          <button
                            key={cat}
                            onClick={() => {
                              setSearchQuery(cat);
                              setShowSuggestions(false);
                              onGoHome();
                            }}
                            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 rounded-xl transition-colors"
                          >
                            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                              <Package size={14} />
                            </div>
                            <span className="text-sm font-bold text-slate-700">{cat}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {productSuggestions.length > 0 && (
                      <div>
                        <h4 className="px-4 py-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">Products</h4>
                        {productSuggestions.map(p => (
                          <button
                            key={p.id}
                            onClick={() => {
                              setShowSuggestions(false);
                              onSelectProduct(p);
                            }}
                            className="w-full flex items-center gap-4 px-4 py-3 hover:bg-slate-50 rounded-xl transition-all text-left group"
                          >
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                              <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                            </div>
                            <div className="flex-grow">
                              <p className="text-sm font-bold text-slate-900 leading-tight">{p.name}</p>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{p.category}</p>
                            </div>
                            <p className="text-xs font-black text-indigo-600">{formatPrice(p.price)}</p>
                          </button>
                        ))}
                      </div>
                    )}

                    {productSuggestions.length === 0 && categorySuggestions.length === 0 && (
                      <div className="p-8 text-center">
                        <p className="text-sm text-slate-400 font-medium italic">No matches found for &quot;{searchQuery}&quot;</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 lg:gap-3">
            <button
              onClick={onOpenWishlist}
              className="hidden sm:flex items-center justify-center w-11 h-11 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-pink-600 transition-colors relative"
              aria-label="Open Wishlist"
            >
              <Heart size={20} />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-pink-500 text-white text-[9px] font-black w-4 h-4 flex items-center justify-center rounded-full border border-white">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              onClick={onOpenCart}
              className={`flex items-center justify-center w-11 h-11 rounded-xl transition-all relative group ${
                isCartPulsing ? 'bg-indigo-600 scale-105 shadow-md' : 'bg-slate-50 hover:bg-slate-100'
              }`}
              aria-label="Open Cart"
            >
              <ShoppingCart size={20} className={`transition-colors ${isCartPulsing ? 'text-white' : 'text-slate-600 group-hover:text-indigo-600'}`} />
              {cartCount > 0 && (
                <span className={`absolute -top-1 -right-1 text-white text-[9px] font-black min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full border-2 border-white transition-all ${isCartPulsing ? 'bg-emerald-500 scale-110' : 'bg-indigo-600'}`}>
                  {cartCount}
                </span>
              )}
            </button>

            <div className="relative" ref={userPanelRef}>
              <div
                onClick={() => user.isLoggedIn ? setShowUserPanel(!showUserPanel) : onOpenLogin()}
                className="flex items-center gap-2 lg:gap-3 bg-slate-900 text-white pl-3 lg:pl-4 pr-1.5 py-1.5 rounded-2xl cursor-pointer hover:bg-slate-800 transition-all group"
              >
                <div className="flex flex-col items-end leading-none hidden sm:flex">
                  <span className="text-[8px] text-slate-400 font-black uppercase tracking-widest mb-0.5">
                    {isAdmin ? 'Admin' : 'Account'}
                  </span>
                  <span className="text-[11px] font-black truncate max-w-[80px] lg:max-w-[110px]">
                    {user.isLoggedIn ? (user.name || 'User').split(' ')[0] : 'Sign In'}
                  </span>
                </div>
                <div className="w-8 h-8 lg:w-9 lg:h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg text-white font-black text-xs lg:text-sm">
                  {user.isLoggedIn ? (user.name || 'U').charAt(0) : <UserIcon size={16} />}
                </div>
                {user.isLoggedIn && <ChevronDown size={14} className={`text-slate-400 transition-transform ${showUserPanel ? 'rotate-180' : ''}`} />}
              </div>

              {showUserPanel && user.isLoggedIn && (
                <div className="absolute top-full right-0 mt-3 w-64 bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-slide-up z-[200]">
                  <div className="p-5 bg-slate-50 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black text-lg">
                        {(user.name || 'U').charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-black text-slate-900 text-sm truncate">{user.name || 'User'}</h4>
                        <p className="text-[10px] font-bold text-slate-400 truncate">{user.email}</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-2">
                    <button onClick={() => { onOpenAccount(); setShowUserPanel(false); }} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 rounded-xl transition-colors text-slate-700 font-bold text-sm">
                      <UserCircle size={18} className="text-slate-400" /> My Profile & Orders
                    </button>
                    {isAdmin && (
                      <button onClick={() => { onOpenAdmin(); setShowUserPanel(false); }} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-indigo-50 rounded-xl transition-colors text-indigo-600 font-bold text-sm">
                        <ShieldCheck size={18} /> Admin Inventory Hub
                      </button>
                    )}
                    <div className="h-[1px] bg-slate-100 my-2 mx-2" />
                    <button onClick={() => { onLogout(); setShowUserPanel(false); }} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-red-50 rounded-xl transition-colors text-red-600 font-bold text-sm">
                      <LogOut size={18} /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
