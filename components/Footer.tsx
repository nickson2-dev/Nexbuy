import React from 'react';
import { Phone, Mail, MapPin, MessageCircle } from 'lucide-react';
import { SELLER_CONTACT } from '../constants';

interface FooterProps {
  onNavigate: (view: string) => void;
  categories: string[];
}

const Footer: React.FC<FooterProps> = ({ onNavigate, categories }) => {
  const displayCategories = categories.filter(c => c !== 'All').slice(0, 5);

  return (
    <footer className="bg-slate-900 text-white pt-16 pb-24 md:pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
        <div>
          <div className="flex items-center gap-2 mb-5 cursor-pointer" onClick={() => onNavigate('home')}>
            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center font-black text-sm italic text-white">NX</div>
            <span className="text-xl font-black tracking-tighter text-white">NEXOTA</span>
          </div>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            Uganda&apos;s premier e-commerce destination for verified electronics, tech gear, and curated digital art. Cash on Delivery & direct seller support.
          </p>
        </div>

        <div>
          <h4 className="font-black text-white mb-5 uppercase tracking-widest text-xs">Shop</h4>
          <ul className="space-y-3">
            <li>
              <button onClick={() => onNavigate('home')} className="text-slate-400 hover:text-white text-sm transition-colors">
                All Products
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('art')} className="text-slate-400 hover:text-white text-sm transition-colors">
                Digital Art Gallery
              </button>
            </li>
            {displayCategories.map(cat => (
              <li key={cat}>
                <button
                  onClick={() => onNavigate(cat)}
                  className="text-slate-400 hover:text-white text-sm transition-colors text-left"
                >
                  {cat}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-black text-white mb-5 uppercase tracking-widest text-xs">Customer Care</h4>
          <ul className="space-y-3">
            {[
              { label: 'Track Your Order', view: 'track-order' },
              { label: 'Help Center', view: 'help-center' },
              { label: 'Shipping Info', view: 'shipping-info' },
              { label: 'Returns & Exchanges', view: 'returns-exchanges' },
              { label: 'Privacy Policy', view: 'privacy-policy' },
              { label: 'Terms of Use', view: 'terms-of-use' },
            ].map(item => (
              <li key={item.view}>
                <button
                  onClick={() => onNavigate(item.view)}
                  className="text-slate-400 hover:text-white text-sm transition-colors text-left"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-black text-white mb-5 uppercase tracking-widest text-xs">Buy & Talk to Seller</h4>
          <div className="space-y-4">
            <a
              href={`tel:${SELLER_CONTACT.phoneRaw}`}
              className="flex items-center gap-3 text-slate-300 hover:text-emerald-400 text-sm font-bold transition-colors"
            >
              <Phone size={16} className="text-emerald-400 shrink-0" />
              <span>{SELLER_CONTACT.phoneRaw}</span>
            </a>
            <a
              href={`https://wa.me/${SELLER_CONTACT.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 text-slate-300 hover:text-emerald-400 text-sm font-bold transition-colors"
            >
              <MessageCircle size={16} className="text-emerald-400 shrink-0" />
              <span>WhatsApp Order Desk</span>
            </a>
            <a
              href={`mailto:${SELLER_CONTACT.email}`}
              className="flex items-center gap-3 text-slate-300 hover:text-indigo-400 text-sm font-bold transition-colors break-all"
            >
              <Mail size={16} className="text-indigo-400 shrink-0" />
              <span>{SELLER_CONTACT.email}</span>
            </a>
            <div className="flex items-center gap-3 text-slate-400 text-sm">
              <MapPin size={16} className="text-slate-500 shrink-0" />
              <span>{SELLER_CONTACT.location}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4">
        <p className="text-slate-500 text-xs">
          © {new Date().getFullYear()} Nexota Uganda. All rights reserved. Cash on Delivery & Direct Seller Fulfillment.
        </p>
        <div className="flex gap-6">
          <button onClick={() => onNavigate('terms-of-use')} className="text-slate-500 hover:text-white text-xs transition-colors">Terms of Use</button>
          <button onClick={() => onNavigate('privacy-policy')} className="text-slate-500 hover:text-white text-xs transition-colors">Privacy Policy</button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
