import React from 'react';
import { Home, Heart, Settings, User as UserIcon, LogOut, ShieldCheck, Sparkles, Phone, Mail, Truck, X } from 'lucide-react';
import { User } from '../types';
import Logo from './Logo';
import { SELLER_CONTACT } from '../constants';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  user: User;
  isAdmin: boolean;
  wishlistCount: number;
  onLogout: () => void;
  onOpenLogin: () => void;
  isOpen?: boolean;
  onClose?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
  user,
  isAdmin,
  wishlistCount,
  onLogout,
  onOpenLogin,
  isOpen = true,
  onClose,
}) => {
  const NavItem = ({
    icon: Icon,
    label,
    view,
    active,
    badge,
  }: {
    icon: React.ElementType;
    label: string;
    view: string;
    active: boolean;
    badge?: number;
  }) => (
    <button
      onClick={() => onNavigate(view)}
      title={label}
      className={`w-full flex items-center justify-center lg:justify-between px-3 lg:px-4 py-3 rounded-xl transition-all duration-150 ${
        active
          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
          : 'text-slate-400 hover:bg-white/5 hover:text-white'
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <Icon size={19} className="shrink-0" />
        <span className="hidden lg:inline text-xs font-bold tracking-wide truncate">{label}</span>
      </div>
      {badge !== undefined && badge > 0 && (
        <span className="hidden lg:inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10px] font-black bg-pink-500 text-white">
          {badge}
        </span>
      )}
    </button>
  );

  if (!isOpen) return null;

  return (
    <aside className="hidden md:flex flex-col w-20 lg:w-64 h-screen sticky top-0 bg-slate-950 border-r border-white/10 p-4 z-[160] shrink-0">
      <div className="flex items-center justify-between gap-2 mb-8 px-1 lg:px-2">
        <div
          className="flex items-center gap-3 cursor-pointer"
          onClick={() => onNavigate('home')}
        >
          <Logo light showText={false} className="lg:hidden mx-auto" />
          <Logo light className="hidden lg:flex" />
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sidebar"
            title="Close Sidebar"
            className="flex p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="flex-grow space-y-1.5 overflow-y-auto no-scrollbar">
        <p className="hidden lg:block text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 mb-2">
          Shop
        </p>
        <NavItem icon={Home} label="Storefront" view="home" active={currentView === 'home'} />
        <NavItem icon={Sparkles} label="Digital Art" view="art" active={currentView === 'art'} />
        <NavItem icon={Truck} label="Track Order" view="track-order" active={currentView === 'track-order'} />
        <NavItem
          icon={Heart}
          label="Wishlist"
          view="wishlist"
          active={currentView === 'wishlist'}
          badge={wishlistCount}
        />

        {isAdmin && (
          <>
            <div className="pt-5 pb-1">
              <div className="h-[1px] bg-white/10 mx-2 mb-4" />
              <p className="hidden lg:block text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 mb-2">
                Management
              </p>
            </div>
            <NavItem icon={ShieldCheck} label="Admin Inventory" view="admin" active={currentView === 'admin'} />
          </>
        )}

        <div className="pt-5 pb-1">
          <div className="h-[1px] bg-white/10 mx-2 mb-4" />
          <p className="hidden lg:block text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 mb-2">
            Account
          </p>
        </div>

        <NavItem icon={UserIcon} label="Profile & Orders" view="account" active={currentView === 'account'} />
        <NavItem icon={Settings} label="Settings" view="settings" active={currentView === 'settings'} />

        {/* Direct Seller Contact Box in Sidebar */}
        <div className="hidden lg:block pt-5">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2">
            <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Seller Direct</p>
            <a
              href={`tel:${SELLER_CONTACT.phoneRaw}`}
              className="flex items-center gap-2 text-xs font-bold text-white hover:text-emerald-400 transition-colors"
            >
              <Phone size={13} className="text-emerald-400 shrink-0" />
              <span>{SELLER_CONTACT.phoneRaw}</span>
            </a>
            <a
              href={`mailto:${SELLER_CONTACT.email}`}
              className="flex items-center gap-2 text-[11px] font-medium text-slate-300 hover:text-indigo-400 transition-colors break-all"
            >
              <Mail size={13} className="text-indigo-400 shrink-0" />
              <span>{SELLER_CONTACT.email}</span>
            </a>
          </div>
        </div>
      </nav>

      {user.isLoggedIn ? (
        <div className="mt-auto pt-4 border-t border-white/10">
          <div
            className="bg-white/5 rounded-xl p-2.5 border border-white/5 hover:bg-white/10 transition-colors cursor-pointer"
            onClick={() => onNavigate('account')}
          >
            <div className="flex items-center justify-center lg:justify-start gap-3">
              <div className="w-9 h-9 bg-indigo-600 text-white rounded-lg flex items-center justify-center font-black text-sm shrink-0">
                {(user.name || 'U').charAt(0)}
              </div>
              <div className="hidden lg:block overflow-hidden">
                <p className="text-xs font-bold text-white truncate">{user.name || 'User'}</p>
                <p className="text-[10px] text-indigo-400 font-semibold">
                  {isAdmin ? 'Administrator' : 'Customer'}
                </p>
              </div>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="hidden lg:flex items-center gap-2.5 w-full mt-2.5 px-3 py-2 text-red-400 hover:text-red-300 transition-colors font-bold text-xs"
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      ) : (
        <div className="mt-auto pt-4 border-t border-white/10">
          <button
            onClick={onOpenLogin}
            className="w-full bg-white/10 hover:bg-white/15 text-white rounded-xl py-3 font-bold text-xs transition-all"
          >
            <span className="hidden lg:inline">Sign In</span>
            <UserIcon size={18} className="lg:hidden mx-auto" />
          </button>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;