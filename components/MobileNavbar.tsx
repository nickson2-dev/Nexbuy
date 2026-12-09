import React from 'react';
import { Home, Search, ShoppingBag, Menu } from 'lucide-react';

interface MobileNavbarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  onOpenCart: () => void;
  onOpenSearch: () => void;
  onOpenMenu: () => void;
  cartCount: number;
}

const MobileNavbar: React.FC<MobileNavbarProps> = ({
  currentView,
  onNavigate,
  onOpenCart,
  onOpenSearch,
  onOpenMenu,
  cartCount,
}) => {
  const NavItem = ({
    icon: Icon,
    label,
    active,
    onClick,
    count,
  }: {
    icon: React.ElementType;
    label: string;
    active: boolean;
    onClick: () => void;
    count?: number;
  }) => (
    <button
      onClick={onClick}
      className={`relative flex flex-col items-center justify-center gap-1 flex-1 h-full transition-colors ${
        active ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'
      }`}
    >
      <div className="relative">
        <Icon size={20} strokeWidth={active ? 2.4 : 2} />
        {count !== undefined && count > 0 && (
          <span className="absolute -top-1.5 -right-2.5 bg-indigo-600 text-white text-[9px] font-black min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full border border-white">
            {count}
          </span>
        )}
      </div>
      <span className="text-[10px] font-bold tracking-tight">{label}</span>
    </button>
  );

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white/95 backdrop-blur-xl border-t border-slate-200 flex items-center justify-around px-2 z-[160] shadow-[0_-6px_24px_rgba(15,23,42,0.06)]"
    >
      <NavItem
        icon={Home}
        label="Shop"
        active={currentView === 'home'}
        onClick={() => onNavigate('home')}
      />
      <NavItem
        icon={Search}
        label="Search"
        active={false}
        onClick={onOpenSearch}
      />
      <NavItem
        icon={ShoppingBag}
        label="Cart"
        active={false}
        onClick={onOpenCart}
        count={cartCount}
      />
      <NavItem
        icon={Menu}
        label="Menu"
        active={['wishlist', 'art', 'account', 'settings', 'admin'].includes(currentView)}
        onClick={onOpenMenu}
      />
    </nav>
  );
};

export default MobileNavbar;
