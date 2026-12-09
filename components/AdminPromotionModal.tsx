import React, { useState, useEffect } from 'react';
import { Product, PromotionCard } from '../types';
import { PRODUCT_CATEGORIES } from '../constants';
import ButtonLoader from './ButtonLoader';
import { X, Flame, Upload, Camera, AlertCircle, Tag } from 'lucide-react';

interface AdminPromotionModalProps {
  isOpen: boolean;
  editingPromo: PromotionCard | null;
  products: Product[];
  onClose: () => void;
  onSubmit: (promoData: Omit<PromotionCard, 'id' | 'createdAt'>, existingId?: string) => Promise<void>;
}

const emptyPromo = (): Omit<PromotionCard, 'id' | 'createdAt'> => ({
  title: '',
  subtitle: '',
  badgeText: 'HOT DEAL',
  discountLabel: '',
  image: '',
  productId: '',
  category: '',
  themeColor: 'orange',
  active: true,
});

const compressPromoImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX = 700;
        let width = img.width;
        let height = img.height;
        if (width > MAX || height > MAX) {
          if (width > height) {
            height = Math.round((height * MAX) / width);
            width = MAX;
          } else {
            width = Math.round((width * MAX) / height);
            height = MAX;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
};

const AdminPromotionModal: React.FC<AdminPromotionModalProps> = ({
  isOpen,
  editingPromo,
  products,
  onClose,
  onSubmit,
}) => {
  const [form, setForm] = useState<Omit<PromotionCard, 'id' | 'createdAt'>>(emptyPromo());
  const [saving, setSaving] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setFormError(null);
    if (editingPromo) {
      const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = editingPromo;
      setForm({ ...emptyPromo(), ...rest });
    } else {
      setForm(emptyPromo());
    }
  }, [editingPromo, isOpen]);

  if (!isOpen) return null;

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessingImage(true);
    setFormError(null);
    try {
      const dataUrl = await compressPromoImage(file);
      setForm(prev => ({ ...prev, image: dataUrl }));
    } catch {
      setFormError('Could not process image. Please try another photo.');
    } finally {
      setProcessingImage(false);
      e.target.value = '';
    }
  };

  const handleProductSelect = (productId: string) => {
    const prod = products.find(p => p.id === productId);
    setForm(prev => ({
      ...prev,
      productId,
      image: prev.image || prod?.image || '',
      category: prod ? prod.category : prev.category,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.title.trim()) {
      setFormError('Promotion title is required.');
      return;
    }
    setSaving(true);
    try {
      await onSubmit(form, editingPromo?.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const themeOptions: { id: PromotionCard['themeColor']; label: string; preview: string }[] = [
    { id: 'orange', label: 'Hot Orange', preview: 'bg-gradient-to-r from-orange-500 to-rose-600' },
    { id: 'indigo', label: 'Royal Indigo', preview: 'bg-gradient-to-r from-indigo-600 to-violet-600' },
    { id: 'emerald', label: 'UGX Deal Green', preview: 'bg-gradient-to-r from-emerald-600 to-teal-600' },
    { id: 'slate', label: 'Midnight Dark', preview: 'bg-gradient-to-r from-slate-900 to-slate-800' },
  ];

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white rounded-[32px] p-6 md:p-8 shadow-2xl max-h-[90vh] overflow-y-auto animate-slide-up">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-xl md:text-2xl font-black uppercase italic tracking-tight flex items-center gap-2">
              <Flame className="text-orange-500" size={22} />
              {editingPromo ? 'Edit Hot Promotion Card' : 'New Hot Promotion Card'}
            </h3>
            <p className="text-slate-500 text-xs font-medium mt-0.5">
              Highlight flash deals and special offers right at the top of your store.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-slate-100 text-slate-500 hover:text-red-500 rounded-xl transition-colors"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {formError && (
          <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-700 text-xs font-bold">
            <AlertCircle size={18} className="shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Promotion Headline *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Weekend Tech Rollback"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Discount Highlight
              </label>
              <input
                type="text"
                value={form.discountLabel || ''}
                onChange={(e) => setForm({ ...form, discountLabel: e.target.value })}
                placeholder="e.g. SAVE 25% or UGX 50,000 OFF"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-black text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
              Subtitle / Deal Details
            </label>
            <input
              type="text"
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              placeholder="e.g. Cash on Delivery across Kampala • Limited stock available"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Badge Label
              </label>
              <input
                type="text"
                value={form.badgeText}
                onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                placeholder="HOT DEAL"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-black text-xs uppercase"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Link Product (Optional)
              </label>
              <select
                value={form.productId || ''}
                onChange={(e) => handleProductSelect(e.target.value)}
                className="w-full px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-xs"
              >
                <option value="">Any / None</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Link Category (Optional)
              </label>
              <select
                value={form.category || ''}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-xs"
              >
                <option value="">All Categories</option>
                {PRODUCT_CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Card Theme Picker */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
              Card Color Theme
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {themeOptions.map(t => (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setForm({ ...form, themeColor: t.id })}
                  className={`p-2.5 rounded-2xl border-2 text-left transition-all ${
                    form.themeColor === t.id ? 'border-slate-900 shadow-sm' : 'border-slate-100'
                  }`}
                >
                  <div className={`h-5 w-full rounded-lg mb-1.5 ${t.preview}`} />
                  <p className="text-[10px] font-black text-slate-700">{t.label}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Optional Promo Image Upload from Device */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                Promotion Image (Optional)
              </span>
              {form.image && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, image: '' })}
                  className="text-[10px] font-black text-red-600 uppercase"
                >
                  Remove Photo
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {form.image && (
                <img
                  src={form.image}
                  alt="Promotion preview"
                  className="w-16 h-16 rounded-xl object-cover border border-slate-200 bg-white"
                />
              )}
              <label className="px-4 py-2.5 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-[11px] font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors">
                <Upload size={14} />
                {processingImage ? 'Compressing...' : 'Upload Photo'}
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
              <label className="px-4 py-2.5 bg-white border border-slate-200 hover:border-indigo-400 text-slate-700 rounded-xl text-[11px] font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors">
                <Camera size={14} className="text-indigo-600" />
                Camera
                <input type="file" accept="image/*" capture="environment" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
          </div>

          <label className="flex items-center gap-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="w-5 h-5 accent-indigo-600"
            />
            <div>
              <p className="text-xs font-black text-slate-900 uppercase">Show on Storefront Now</p>
              <p className="text-[10px] text-slate-400">Uncheck to pause this promotion card without deleting it</p>
            </div>
          </label>

          <button
            type="submit"
            disabled={saving || processingImage}
            className="w-full h-13 py-3.5 bg-slate-900 hover:bg-indigo-600 disabled:opacity-60 text-white rounded-2xl font-black uppercase text-xs tracking-widest transition-all shadow-lg flex items-center justify-center gap-2"
          >
            {saving ? (
              <ButtonLoader />
            ) : (
              <>
                <Tag size={16} />
                {editingPromo ? 'Save Promotion Card' : 'Publish Hot Promotion Card'}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminPromotionModal;
