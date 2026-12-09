import React, { useState, useEffect } from 'react';
import { ChevronLeft, Globe, Shield, Phone, Mail, CheckCircle2 } from 'lucide-react';
import { useCurrency, CURRENCIES, CurrencyCode } from '../src/context/CurrencyContext';
import { SELLER_CONTACT } from '../constants';

interface SettingsPageProps {
  onBack: () => void;
}

const SettingsPage: React.FC<SettingsPageProps> = ({ onBack }) => {
  const { currency, setCurrency } = useCurrency();
  const [region, setRegion] = useState(() => {
    try {
      return localStorage.getItem('nexota_region') || 'Uganda (Kampala & Nationwide)';
    } catch {
      return 'Uganda (Kampala & Nationwide)';
    }
  });
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('nexota_region', region);
    } catch {
      // Ignore storage restriction
    }
  }, [region]);

  const handleCurrencyChange = (code: CurrencyCode) => {
    setCurrency(code);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 md:py-16 animate-fade-in">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-400 hover:text-indigo-600 font-black uppercase text-[10px] tracking-widest mb-10 transition-all group"
      >
        <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        Return to Store
      </button>

      <div className="mb-12 flex items-center justify-between">
        <div>
          <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tighter uppercase italic mb-2">Store Settings</h1>
          <p className="text-slate-500 font-medium">Configure your display currency and regional delivery preferences.</p>
        </div>
        {savedNotice && (
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold">
            <CheckCircle2 size={16} /> Saved
          </div>
        )}
      </div>

      <div className="space-y-8">
        <div className="bg-white p-8 md:p-10 rounded-[36px] border border-slate-100 shadow-sm space-y-6">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] flex items-center gap-3">
            <Globe size={16} className="text-indigo-600" /> Currency & Delivery Region
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Display Currency</label>
              <select
                value={currency.code}
                onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
              >
                {(Object.keys(CURRENCIES) as CurrencyCode[]).map(code => (
                  <option key={code} value={code}>
                    {code} — {CURRENCIES[code].label} ({CURRENCIES[code].symbol})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Delivery Region</label>
              <select
                value={region}
                onChange={(e) => {
                  setRegion(e.target.value);
                  setSavedNotice(true);
                  setTimeout(() => setSavedNotice(false), 2000);
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
              >
                <option>Uganda (Kampala & Nationwide)</option>
                <option>East Africa (Kenya, Tanzania, Rwanda)</option>
                <option>International</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 p-8 md:p-10 rounded-[36px] text-white space-y-6">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] flex items-center gap-3">
            <Shield size={16} className="text-emerald-400" /> Direct Seller Support
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            All orders on Nexota use Cash on Delivery or direct confirmation with our seller team. No online card details are collected on this site.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <a href={`tel:${SELLER_CONTACT.phoneRaw}`} className="p-5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl flex items-center gap-3 transition-colors">
              <Phone size={20} className="text-emerald-400" />
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Phone / WhatsApp</p>
                <p className="text-sm font-bold">{SELLER_CONTACT.phoneRaw}</p>
              </div>
            </a>
            <a href={`mailto:${SELLER_CONTACT.email}`} className="p-5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl flex items-center gap-3 transition-colors">
              <Mail size={20} className="text-indigo-400" />
              <div className="min-w-0">
                <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Seller Email</p>
                <p className="text-sm font-bold truncate">{SELLER_CONTACT.email}</p>
              </div>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
