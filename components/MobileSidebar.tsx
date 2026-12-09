import React, { useEffect } from 'react';
import {
  X, Home, Heart, Settings, User as UserIcon, LogOut,
  ShieldCheck, Sparkles, Phone, Mail, MessageCircle, ChevronRight, Layers, Truck
} from 'lucide-react';
import { User } from '../types';
import { SELLER_CONTACT } from '../constants';

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  currentView: string;
  user: User;
  isAdmin: boolean;
  wishlistCount: number;
  onLogout: () => void;
  onOpenLogin: () => void;
  onNavigate: (view: string) => void;
  categories: string[];
}

const MobileSidebar: React.FC<MobileSidebarProps> = ({
  isOpen,
  onClose,
  currentView,
  user,
  isAdmin,
  wishlistCount,
  onLogout,
  onOpenLogin,
  onNavigate,
  categories
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const go = (view: string) => {
    onNavigate(view);
    onClose();
  };

  const MenuRow = ({
    icon: Icon,
    label,
    view,
    badge,
  }: {
    icon: React.ElementType;
    label: string;
    view: string;
    badge?: number;
  }) => {
    const active = currentView === view;
    return (
      <button
        type="button"
        onClick={() => go(view)}
        className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl transition-colors ${
          active ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-slate-50 text-slate-700'
        }`}
      >
        <div className="flex items-center gap-3.5">
          <Icon size={18} className={active ? 'text-indigo-600' : 'text-slate-500'} />
          <span className="text-sm font-bold">{label}</span>
        </div>
        <div className="flex items-center gap-2">
          {badge !== undefined && badge > 0 && (
            <span className="px-2 py-0.5 bg-pink-500 text-white text-[10px] font-black rounded-full">
              {badge}
            </span>
          )}
          <ChevronRight size={16} className="text-slate-300" />
        </div>
      </button>
    );
  };

  return (
    <div
      className={`fixed inset-0 z-[320] md:hidden transition-all duration-200 ${
        isOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'
      }`}
      aria-hidden={!isOpen}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-200 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Sliding Drawer */}
      <aside
        className={`fixed top-0 left-0 bottom-0 w-[85%] max-w-xs bg-white z-[321] shadow-2xl flex flex-col transform transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6 bg-slate-900 text-white">
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-lg font-black">
              {(user.name || 'G').charAt(0)}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors cursor-pointer"
              aria-label="Close Menu"
            >
              <X size={20} />
            </button>
          </div>
          <div>
            <h3 className="text-base font-bold tracking-tight">{user.name || 'Guest Shopper'}</h3>
            <p className="text-emerald-400 text-[10px] font-bold uppercase tracking-widest mt-0.5">
              {isAdmin ? 'Store Administrator' : user.isLoggedIn ? 'Verified Customer' : 'Cash on Delivery Store'}
            </p>
          </div>
        </div>

        <div className="flex-grow overflow-y-auto no-scrollbar p-5 space-y-6">
          {isAdmin && (
            <section>
              <button
                type="button"
                onClick={() => go('admin')}
                className="w-full flex items-center justify-between p-4 bg-indigo-600 text-white rounded-2xl shadow-md"
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck size={18} />
                  <span className="text-xs font-black uppercase tracking-wider">Admin Inventory Hub</span>
                </div>
                <ChevronRight size={16} />
              </button>
            </section>
          )}

          <section className="space-y-1">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 mb-2">
              Navigation
            </h4>
            <MenuRow icon={Home} label="Storefront" view="home" />
            <MenuRow icon={Sparkles} label="Digital Art Gallery" view="art" />
            <MenuRow icon={Truck} label="Track COD Order" view="track-order" />
            <MenuRow icon={Heart} label="Saved Wishlist" view="wishlist" badge={wishlistCount} />
            <MenuRow icon={UserIcon} label="My Account & Orders" view="account" />
            <MenuRow icon={Settings} label="Currency & Settings" view="settings" />
          </section>

          {categories.filter(c => c !== 'All').length > 0 && (
            <section>
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 mb-2 flex items-center gap-1.5">
                <Layers size={12} /> Categories
              </h4>
              <div className="flex flex-wrap gap-2 px-1">
                {categories.filter(c => c !== 'All').map(cat => (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => go(cat)}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 rounded-xl text-xs font-bold transition-colors"
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Direct Seller Contact */}
          <section>
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 mb-2">
              Talk to Seller
            </h4>
            <div className="space-y-2.5 bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <a
                href={`https://wa.me/${SELLER_CONTACT.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 text-xs font-bold text-emerald-600"
              >
                <MessageCircle size={16} /> WhatsApp: {SELLER_CONTACT.phoneRaw}
              </a>
              <a
                href={`tel:${SELLER_CONTACT.phoneRaw}`}
                className="flex items-center gap-3 text-xs font-bold text-slate-800"
              >
                <Phone size={16} className="text-indigo-600" /> Call: {SELLER_CONTACT.phoneRaw}
              </a>
              <a
                href={`mailto:${SELLER_CONTACT.email}`}
                className="flex items-center gap-3 text-xs font-semibold text-slate-600 break-all"
              >
                <Mail size={16} className="text-indigo-600 shrink-0" /> {SELLER_CONTACT.email}
              </a>
            </div>
          </section>
        </div>

        <div className="p-5 border-t border-slate-100">
          {user.isLoggedIn ? (
            <button
              type="button"
              onClick={() => { onLogout(); onClose(); }}
              className="w-full flex items-center justify-center gap-2.5 p-3.5 bg-red-50 text-red-600 rounded-2xl font-bold text-xs uppercase tracking-wider hover:bg-red-100 transition-colors"
            >
              <LogOut size={16} /> Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => { onOpenLogin(); onClose(); }}
              className="w-full p-3.5 bg-slate-900 text-white rounded-2xl font-bold text-xs uppercase tracking-wider hover:bg-indigo-600 transition-colors"
            >
              Sign In / Register
            </button>
          )}
        </div>
      </aside>
    </div>
  );
};

export default MobileSidebar;
