import React, { useState, useEffect } from 'react';
import { Product } from '../types';
import { PRODUCT_CATEGORIES } from '../constants';
import { formatUGX } from '../src/context/CurrencyContext';
import ButtonLoader from './ButtonLoader';
import { X, Plus, Upload, Zap, Camera, Star, ImagePlus, AlertCircle } from 'lucide-react';

interface AdminProductModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  onClose: () => void;
  onSubmit: (productData: Omit<Product, 'id'>, existingId?: string) => Promise<void>;
}

const MAX_IMAGES = 8;

const emptyForm = (): Omit<Product, 'id'> => ({
  sku: '',
  name: '',
  price: 0,
  originalPrice: 0,
  costPrice: 0,
  category: PRODUCT_CATEGORIES[0],
  sector: 'tech',
  image: '',
  images: [],
  rating: 5.0,
  description: '',
  stock: 10,
  isNew: true,
  isHot: false,
  colors: [],
  specs: {},
  addedByAdmin: true,
});

const compressImageFile = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX = 800;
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
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
};

const AdminProductModal: React.FC<AdminProductModalProps> = ({
  isOpen,
  editingProduct,
  onClose,
  onSubmit,
}) => {
  const [form, setForm] = useState<Omit<Product, 'id'>>(emptyForm());
  const [customCategory, setCustomCategory] = useState('');
  const [specKey, setSpecKey] = useState('');
  const [specVal, setSpecVal] = useState('');
  const [colorInput, setColorInput] = useState('#000000');
  const [saving, setSaving] = useState(false);
  const [processingImages, setProcessingImages] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setFormError(null);
    if (editingProduct) {
      const { id: _id, ...rest } = editingProduct;
      const initialImages = Array.from(
        new Set([
          ...(rest.image ? [rest.image] : []),
          ...(Array.isArray(rest.images) ? rest.images : []),
        ].filter(Boolean))
      );
      setForm({
        ...emptyForm(),
        ...rest,
        image: initialImages[0] || '',
        images: initialImages,
        specs: rest.specs || {},
        colors: rest.colors || [],
      });
      setCustomCategory('');
    } else {
      setForm(emptyForm());
      setCustomCategory('');
    }
  }, [editingProduct, isOpen]);

  if (!isOpen) return null;

  const uploadedImages = form.images || [];

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setFormError(null);
    const remainingSlots = MAX_IMAGES - uploadedImages.length;
    if (remainingSlots <= 0) {
      setFormError(`Maximum of ${MAX_IMAGES} images per product reached.`);
      e.target.value = '';
      return;
    }

    const filesToProcess = Array.from(fileList).slice(0, remainingSlots);
    setProcessingImages(true);
    try {
      const compressedList = await Promise.all(filesToProcess.map(compressImageFile));
      setForm(prev => {
        const nextImages = [...(prev.images || []), ...compressedList].slice(0, MAX_IMAGES);
        return {
          ...prev,
          images: nextImages,
          image: nextImages[0] || '',
        };
      });
    } catch {
      setFormError('Could not process one or more photos. Please choose valid image files.');
    } finally {
      setProcessingImages(false);
      e.target.value = '';
    }
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setForm(prev => {
      const nextImages = (prev.images || []).filter((_, idx) => idx !== indexToRemove);
      return {
        ...prev,
        images: nextImages,
        image: nextImages[0] || '',
      };
    });
  };

  const handleSetCoverImage = (index: number) => {
    if (index === 0) return;
    setForm(prev => {
      const current = [...(prev.images || [])];
      const [chosen] = current.splice(index, 1);
      const nextImages = [chosen, ...current];
      return {
        ...prev,
        images: nextImages,
        image: nextImages[0] || '',
      };
    });
  };

  const addSpec = () => {
    if (!specKey.trim() || !specVal.trim()) return;
    setForm(prev => ({
      ...prev,
      specs: { ...(prev.specs || {}), [specKey.trim()]: specVal.trim() },
    }));
    setSpecKey('');
    setSpecVal('');
  };

  const removeSpec = (key: string) => {
    setForm(prev => {
      const next = { ...(prev.specs || {}) };
      delete next[key];
      return { ...prev, specs: next };
    });
  };

  const addColor = () => {
    if (!colorInput) return;
    setForm(prev => ({
      ...prev,
      colors: Array.from(new Set([...(prev.colors || []), colorInput])),
    }));
  };

  const removeColor = (color: string) => {
    setForm(prev => ({
      ...prev,
      colors: (prev.colors || []).filter(c => c !== color),
    }));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.name.trim()) {
      setFormError('Product name is required.');
      return;
    }
    if (form.price <= 0) {
      setFormError('Selling price in UGX must be greater than 0.');
      return;
    }
    if (uploadedImages.length === 0) {
      setFormError('Please upload at least one product photo from your phone or device.');
      return;
    }

    const finalCategory = customCategory.trim() || form.category;

    setSaving(true);
    try {
      await onSubmit(
        {
          ...form,
          category: finalCategory,
          image: uploadedImages[0],
          images: uploadedImages,
          addedByAdmin: true,
        },
        editingProduct?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const estimatedProfit = form.price > 0 && form.costPrice > 0 ? form.price - form.costPrice : null;

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-3xl bg-white rounded-[36px] p-6 md:p-10 shadow-2xl max-h-[90vh] overflow-y-auto animate-slide-up">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-2xl md:text-3xl font-black uppercase italic tracking-tight">
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h3>
            <p className="text-slate-500 text-xs font-medium mt-1">
              All prices in UGX • Upload photos directly from your phone or computer.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 bg-slate-100 text-slate-500 hover:text-red-500 rounded-xl transition-colors"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {formError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-700 text-xs font-bold">
            <AlertCircle size={18} className="shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Sony WH-1000XM5 Headphones"
                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                SKU (Optional)
              </label>
              <input
                type="text"
                value={form.sku || ''}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="Auto-generated"
                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-mono font-bold text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Selling Price (UGX) *
              </label>
              <input
                type="number"
                step="100"
                min="0"
                required
                value={form.price || ''}
                onChange={(e) => setForm({ ...form, price: Math.max(0, parseFloat(e.target.value) || 0) })}
                placeholder="e.g. 250000"
                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-black text-sm"
              />
              {form.price > 0 && (
                <p className="text-[10px] font-bold text-indigo-600 ml-1">
                  Display: {formatUGX(form.price)}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Old / Compare Price (UGX)
              </label>
              <input
                type="number"
                step="100"
                min="0"
                value={form.originalPrice || ''}
                onChange={(e) => setForm({ ...form, originalPrice: Math.max(0, parseFloat(e.target.value) || 0) })}
                placeholder="Optional e.g. 320000"
                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-sm"
              />
              {form.originalPrice && form.originalPrice > form.price && form.price > 0 && (
                <p className="text-[10px] font-bold text-rose-600 ml-1">
                  Auto Deal: -{Math.round(((form.originalPrice - form.price) / form.originalPrice) * 100)}% OFF
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Cost Price (UGX)
              </label>
              <input
                type="number"
                step="100"
                min="0"
                value={form.costPrice || ''}
                onChange={(e) => setForm({ ...form, costPrice: Math.max(0, parseFloat(e.target.value) || 0) })}
                placeholder="e.g. 180000"
                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-black text-sm"
              />
              {estimatedProfit !== null && (
                <p className={`text-[10px] font-bold ml-1 ${estimatedProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  Margin: {formatUGX(estimatedProfit)} / unit
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Stock Quantity *
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: Math.max(0, parseInt(e.target.value) || 0) })}
                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-black text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-sm"
              >
                {PRODUCT_CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Or Custom Category
              </label>
              <input
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="Optional custom category"
                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Store Section
              </label>
              <select
                value={form.sector || 'tech'}
                onChange={(e) => setForm({ ...form, sector: e.target.value as 'tech' | 'art' })}
                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-sm"
              >
                <option value="tech">Main Store (Tech & Gear)</option>
                <option value="art">Digital Art Gallery</option>
              </select>
            </div>
          </div>

          {/* Direct Phone Multi-Image Upload (No Links) */}
          <div className="space-y-3 p-5 bg-slate-50 rounded-3xl border border-slate-200">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">
                  Product Photos ({uploadedImages.length}/{MAX_IMAGES}) *
                </label>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                  Select one or multiple photos directly from your phone gallery or camera.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="px-5 py-4 bg-slate-900 hover:bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2.5 cursor-pointer transition-colors shadow-md">
                <Upload size={18} />
                {processingImages ? 'Compressing Photos...' : 'Upload Photos from Phone'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={processingImages || uploadedImages.length >= MAX_IMAGES}
                  onChange={handleFilesSelected}
                  className="hidden"
                />
              </label>

              <label className="px-5 py-4 bg-white hover:bg-indigo-50 text-slate-800 border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2.5 cursor-pointer transition-colors">
                <Camera size={18} className="text-indigo-600" />
                Take Photo Now
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  disabled={processingImages || uploadedImages.length >= MAX_IMAGES}
                  onChange={handleFilesSelected}
                  className="hidden"
                />
              </label>
            </div>

            {uploadedImages.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {uploadedImages.map((imgSrc, idx) => (
                  <div
                    key={`${idx}-${imgSrc.slice(-16)}`}
                    className={`relative rounded-2xl overflow-hidden bg-white border-2 aspect-square group ${
                      idx === 0 ? 'border-indigo-600 shadow-md' : 'border-slate-200'
                    }`}
                  >
                    <img src={imgSrc} alt={`Product photo ${idx + 1}`} className="w-full h-full object-cover" />
                    {idx === 0 ? (
                      <span className="absolute top-2 left-2 px-2 py-0.5 bg-indigo-600 text-white text-[9px] font-black uppercase rounded-md flex items-center gap-1 shadow">
                        <Star size={10} fill="currentColor" /> Cover
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetCoverImage(idx)}
                        className="absolute bottom-2 left-2 right-2 py-1 bg-slate-900/85 text-white text-[9px] font-black uppercase rounded-lg opacity-95 hover:bg-indigo-600 transition-colors"
                      >
                        Set Cover
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      aria-label={`Remove photo ${idx + 1}`}
                      className="absolute top-2 right-2 w-7 h-7 bg-red-600/90 hover:bg-red-700 text-white rounded-full flex items-center justify-center shadow"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}

                {uploadedImages.length < MAX_IMAGES && (
                  <label className="rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-white/70 hover:bg-indigo-50/40 aspect-square flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:text-indigo-600 cursor-pointer transition-all">
                    <ImagePlus size={22} />
                    <span className="text-[10px] font-black uppercase tracking-wider">Add More</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={processingImages}
                      onChange={handleFilesSelected}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            ) : (
              <div className="p-6 bg-white rounded-2xl border border-dashed border-slate-300 text-center">
                <ImagePlus size={28} className="mx-auto text-slate-300 mb-2" />
                <p className="text-xs font-bold text-slate-500">
                  No photos uploaded yet. Tap &quot;Upload Photos from Phone&quot; or &quot;Take Photo Now&quot; above.
                </p>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
              Product Description *
            </label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe features, condition, warranty, and included accessories..."
              className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-sm"
            />
          </div>

          {/* Colors & New Toggle */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Color Options
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="color"
                  value={colorInput}
                  onChange={(e) => setColorInput(e.target.value)}
                  className="w-10 h-10 rounded-xl cursor-pointer border border-slate-200"
                />
                <button
                  type="button"
                  onClick={addColor}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold"
                >
                  + Add Color
                </button>
                {(form.colors || []).map(c => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => removeColor(c)}
                    className="w-7 h-7 rounded-full border-2 border-slate-200 relative group"
                    style={{ backgroundColor: c }}
                    title="Click to remove"
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center gap-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!form.isNew}
                  onChange={(e) => setForm({ ...form, isNew: e.target.checked })}
                  className="w-5 h-5 accent-indigo-600"
                />
                <div>
                  <p className="text-xs font-black text-slate-900 uppercase">New Arrival</p>
                  <p className="text-[10px] text-slate-400">Shows New badge</p>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3.5 bg-rose-50/70 rounded-2xl border border-rose-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!form.isHot}
                  onChange={(e) => setForm({ ...form, isHot: e.target.checked })}
                  className="w-5 h-5 accent-rose-600"
                />
                <div>
                  <p className="text-xs font-black text-rose-700 uppercase">Hot Product</p>
                  <p className="text-[10px] text-rose-500">Pin to Hot Products</p>
                </div>
              </label>
            </div>
          </div>

          {/* Technical Specs */}
          <div className="space-y-3 p-5 bg-slate-50 rounded-3xl border border-slate-200">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Specifications (Optional)
            </label>
            <div className="flex flex-wrap gap-2">
              {Object.entries(form.specs || {}).map(([k, v]) => (
                <div
                  key={k}
                  className="bg-white px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-2 text-xs"
                >
                  <span className="font-black text-slate-500">{k}:</span>
                  <span className="font-bold text-slate-900">{v}</span>
                  <button
                    type="button"
                    onClick={() => removeSpec(k)}
                    className="text-slate-400 hover:text-red-500"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Spec (e.g. Storage)"
                value={specKey}
                onChange={(e) => setSpecKey(e.target.value)}
                className="w-1/2 bg-white px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none"
              />
              <input
                type="text"
                placeholder="Value (e.g. 256GB)"
                value={specVal}
                onChange={(e) => setSpecVal(e.target.value)}
                className="w-1/2 bg-white px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none"
              />
              <button
                type="button"
                onClick={addSpec}
                className="px-4 bg-slate-900 text-white rounded-xl text-xs font-black"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || processingImages}
            className="w-full h-14 bg-slate-900 hover:bg-indigo-600 disabled:opacity-60 text-white rounded-2xl font-black uppercase text-xs tracking-widest transition-all shadow-xl flex items-center justify-center gap-2"
          >
            {saving ? (
              <ButtonLoader />
            ) : (
              <>
                <Zap size={18} />
                {editingProduct ? 'Save Product Changes' : 'Publish Product to Store'}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminProductModal;
