import React, { useState, useEffect } from 'react';
import { X, Minus, Plus, ShoppingBag, Truck, CheckCircle2, ChevronRight, AlertCircle, MapPin, Phone, Home, Globe, DollarSign, MessageCircle, Mail } from 'lucide-react';
import { CartItem, User, ShippingAddress } from '../types';
import { createOrder, fetchShippingRates } from '../services/firebase';
import { useCurrency } from '../src/context/CurrencyContext';
import { SELLER_CONTACT } from '../constants';
import { saveLocalCustomerOrder } from './OrderTrackerPage';

interface CartModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  total: number;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemove: (id: string) => void;
  user: User;
  onClearCart: () => void;
}

const CartModal: React.FC<CartModalProps> = ({
  isOpen,
  onClose,
  items,
  total,
  onUpdateQuantity,
  onRemove,
  user,
  onClearCart
}) => {
  const { formatPrice } = useCurrency();
  const [step, setStep] = useState<'cart' | 'shipping' | 'confirm' | 'success'>('cart');
  const [orderComplete, setOrderComplete] = useState<string | null>(null);
  const [shippingRates, setShippingRates] = useState<Record<string, number>>({});
  const [shippingCost, setShippingCost] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [shippingInfo, setShippingInfo] = useState<ShippingAddress>({
    fullName: user.name !== 'Guest' ? user.name : '',
    address: '',
    city: '',
    country: 'Uganda',
    postalCode: '',
    phone: ''
  });
  const [isLocating, setIsLocating] = useState(false);

  useEffect(() => {
    if (user.name && user.name !== 'Guest' && !shippingInfo.fullName) {
      setShippingInfo(prev => ({ ...prev, fullName: user.name }));
    }
  }, [user.name]);

  useEffect(() => {
    const loadRates = async () => {
      const rates = await fetchShippingRates();
      setShippingRates(rates);
    };
    if (isOpen) loadRates();
  }, [isOpen]);

  useEffect(() => {
    if (shippingInfo.city) {
      const city = shippingInfo.city.trim().toLowerCase();
      const matchingDistrict = Object.keys(shippingRates).find(
        d => d.toLowerCase() === city
      );
      setShippingCost(matchingDistrict ? shippingRates[matchingDistrict] : 0);
    } else {
      setShippingCost(0);
    }
  }, [shippingInfo.city, shippingRates]);

  if (!isOpen) return null;

  const finalTotal = total + shippingCost;

  const handleGetLocation = () => {
    setIsLocating(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setShippingInfo(prev => ({
            ...prev,
            lat: latitude,
            lng: longitude,
            address: `GPS Pin: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
            city: prev.city || 'Kampala',
          }));
          setIsLocating(false);
        },
        () => {
          setIsLocating(false);
          alert('Could not detect location. Please enter your delivery address manually.');
        }
      );
    } else {
      setIsLocating(false);
      alert('Geolocation is not supported by your browser.');
    }
  };

  const buildOrderSummaryText = () => {
    const lines = items.map(i => `• ${i.name} x${i.quantity} (${formatPrice(i.price * i.quantity)})`);
    return `Hello Nexota,\nI would like to order:\n${lines.join('\n')}\n\nTotal: ${formatPrice(finalTotal)}\nPayment: Cash on Delivery\n${shippingInfo.fullName ? `Name: ${shippingInfo.fullName}\n` : ''}${shippingInfo.address ? `Address: ${shippingInfo.address}, ${shippingInfo.city}\n` : ''}${shippingInfo.phone ? `Phone: ${shippingInfo.phone}` : ''}`;
  };

  const handleCheckout = async () => {
    setIsSubmitting(true);
    try {
      const profit = items.reduce((sum, item) => sum + ((item.price - (item.costPrice || 0)) * item.quantity), 0);
      const orderResult = await createOrder({
        userId: user.id || 'guest',
        customerName: shippingInfo.fullName || user.name || 'Customer',
        customerEmail: user.email || 'guest@nexota.ug',
        customerPhone: shippingInfo.phone,
        items,
        total: finalTotal,
        profit,
        status: 'pending',
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        shippingAddress: shippingInfo,
        shippingCost,
        trackingNumber: `NX-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
        estimatedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toLocaleDateString()
      });

      if (orderResult) {
        saveLocalCustomerOrder(orderResult);
        setOrderComplete(orderResult.trackingNumber || orderResult.id);
        onClearCart();
        setStep('success');
      } else {
        alert('Could not submit order online. You can send your order directly to the seller via WhatsApp or Call (+256749804644).');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (step === 'confirm') {
      setStep('shipping');
    } else if (step === 'shipping') {
      setStep('cart');
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[200] overflow-hidden">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleClose} />

      <div className="absolute top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col animate-slide-left">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center">
              <ShoppingBag className="text-indigo-600" />
            </div>
            <h2 className="text-2xl font-black text-slate-900">
              {step === 'shipping' ? 'Delivery Info' : step === 'confirm' ? 'Confirm COD' : step === 'success' ? 'Order Placed' : 'Your Cart'}
            </h2>
          </div>
          <button onClick={handleClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
            <X size={24} />
          </button>
        </div>

        <div className="flex-grow overflow-y-auto p-6">
          {step === 'success' ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-6 animate-fade-in">
              <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center cod-pulse">
                <CheckCircle2 size={46} />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-slate-900">Order Confirmed</h3>
                <p className="text-slate-500 text-sm px-4">
                  Tracking Code: <span className="text-indigo-600 font-black font-mono">{orderComplete}</span>. Pay Cash on Delivery when your order arrives.
                </p>
              </div>
              <div className="w-full bg-slate-50 p-5 rounded-3xl space-y-3 border border-slate-100">
                <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-widest">
                  <span>Payment Method</span>
                  <span className="text-slate-900">Cash on Delivery</span>
                </div>
                <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-widest">
                  <span>Amount Due</span>
                  <span className="text-slate-900 font-black">{formatPrice(finalTotal)}</span>
                </div>
                <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-widest">
                  <span>Seller Contact</span>
                  <span className="text-emerald-600 font-black">{SELLER_CONTACT.phoneRaw}</span>
                </div>
              </div>
              <div className="w-full space-y-2.5">
                <a
                  href={`https://wa.me/${SELLER_CONTACT.whatsappNumber}?text=${encodeURIComponent(
                    `Hello Nexota, I just placed COD order ${orderComplete} (${formatPrice(finalTotal)}). Delivery: ${shippingInfo.address}, ${shippingInfo.city}. Phone: ${shippingInfo.phone}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <MessageCircle size={16} /> Notify Seller on WhatsApp
                </a>
                <button
                  onClick={() => {
                    setStep('cart');
                    setOrderComplete(null);
                    onClose();
                  }}
                  className="w-full h-12 bg-slate-900 hover:bg-indigo-600 text-white rounded-2xl font-bold text-xs uppercase tracking-wider transition-colors"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : step === 'shipping' ? (
            <div className="space-y-6 animate-fade-in">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">Delivery Details</h3>
                <button
                  onClick={handleGetLocation}
                  disabled={isLocating}
                  className="flex items-center gap-2 text-[10px] font-black text-indigo-600 uppercase tracking-widest bg-indigo-50 px-3 py-2 rounded-xl hover:bg-indigo-100 transition-all"
                >
                  <MapPin size={14} />
                  {isLocating ? 'Locating...' : 'Use GPS Pin'}
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Full Name *</label>
                  <input
                    type="text"
                    value={shippingInfo.fullName}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, fullName: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold"
                    placeholder="Your Full Name"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Phone Number *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <Phone size={18} />
                    </div>
                    <input
                      type="tel"
                      value={shippingInfo.phone}
                      onChange={(e) => setShippingInfo({ ...shippingInfo, phone: e.target.value })}
                      className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold"
                      placeholder="+256 7XX XXX XXX"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Delivery Address *</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <Home size={18} />
                    </div>
                    <input
                      type="text"
                      value={shippingInfo.address}
                      onChange={(e) => setShippingInfo({ ...shippingInfo, address: e.target.value })}
                      className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold"
                      placeholder="Street, Building, or Landmark"
                    />
                  </div>
                </div>

                {Object.keys(shippingRates).length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                      Quick-Select Delivery Zone
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(shippingRates).map(([district, cost]) => {
                        const cleanDistrict = district.trim();
                        const selected = shippingInfo.city.trim().toLowerCase() === cleanDistrict.toLowerCase();
                        return (
                          <button
                            key={district}
                            type="button"
                            onClick={() => setShippingInfo(prev => ({ ...prev, city: cleanDistrict }))}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                              selected
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-300'
                            }`}
                          >
                            {cleanDistrict} ({Number(cost) > 0 ? formatPrice(Number(cost)) : 'Free'})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">City / District *</label>
                    <input
                      type="text"
                      value={shippingInfo.city}
                      onChange={(e) => setShippingInfo({ ...shippingInfo, city: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold"
                      placeholder="e.g. Kampala"
                    />
                    {shippingCost > 0 && (
                      <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mt-1 ml-1">
                        Delivery Fee: {formatPrice(shippingCost)}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Country</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Globe size={16} />
                      </div>
                      <input
                        type="text"
                        value={shippingInfo.country}
                        onChange={(e) => setShippingInfo({ ...shippingInfo, country: e.target.value })}
                        className="w-full pl-9 pr-3 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  if (!shippingInfo.fullName || !shippingInfo.address || !shippingInfo.city || !shippingInfo.phone) {
                    alert('Please fill in your name, phone, delivery address, and city.');
                    return;
                  }
                  setStep('confirm');
                }}
                className="w-full bg-slate-900 text-white h-14 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-indigo-600 transition-all shadow-xl"
              >
                Review Order
                <ChevronRight size={20} />
              </button>
            </div>
          ) : step === 'confirm' ? (
            <div className="h-full flex flex-col justify-center space-y-6 animate-fade-in">
              <div className="text-center space-y-3">
                <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto">
                  <Truck size={32} />
                </div>
                <h3 className="text-2xl font-black text-slate-900">Cash on Delivery</h3>
                <p className="text-slate-500 text-sm">No online payment required. Pay cash when our courier delivers to your door.</p>
              </div>

              <div className="w-full bg-slate-50 p-5 rounded-3xl text-left space-y-2 border border-slate-100">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Deliver To:</h4>
                <p className="text-sm font-bold text-slate-900">{shippingInfo.fullName}</p>
                <p className="text-xs text-slate-500">{shippingInfo.address}, {shippingInfo.city}</p>
                <p className="text-xs text-slate-500">{shippingInfo.phone}</p>
                {shippingCost > 0 && (
                  <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                    <span className="text-[10px] font-black text-slate-400 uppercase">Delivery Fee</span>
                    <span className="text-xs font-black text-emerald-600">+{formatPrice(shippingCost)}</span>
                  </div>
                )}
              </div>

              <div className="w-full space-y-3">
                <button
                  disabled={isSubmitting}
                  onClick={handleCheckout}
                  className="w-full bg-slate-900 text-white h-14 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-indigo-600 transition-all shadow-xl disabled:opacity-50"
                >
                  {isSubmitting ? 'Placing Order...' : `Place COD Order — ${formatPrice(finalTotal)}`}
                </button>

                <a
                  href={`https://wa.me/${SELLER_CONTACT.whatsappNumber}?text=${encodeURIComponent(buildOrderSummaryText())}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-12 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all"
                >
                  <MessageCircle size={16} /> Send Order on WhatsApp ({SELLER_CONTACT.phoneRaw})
                </a>

                <button
                  onClick={() => setStep('shipping')}
                  className="w-full text-slate-400 font-bold text-xs hover:text-slate-600 py-2"
                >
                  Edit Delivery Details
                </button>
              </div>

              <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-3">
                <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
                  Questions before ordering? Call <a href={`tel:${SELLER_CONTACT.phoneRaw}`} className="font-black underline">{SELLER_CONTACT.phoneRaw}</a> or email <a href={`mailto:${SELLER_CONTACT.email}`} className="font-black underline">{SELLER_CONTACT.email}</a>.
                </p>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4">
              <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center">
                <ShoppingBag size={48} />
              </div>
              <p className="font-bold">Your cart is empty.</p>
              <button onClick={onClose} className="bg-slate-900 text-white px-8 py-3 rounded-xl font-bold hover:bg-slate-800 transition-all">
                Browse Products
              </button>
            </div>
          ) : (
            <div className="space-y-6 animate-fade-in">
              {items.map((item) => (
                <div key={item.id} className="flex gap-4 group">
                  <div className="w-20 h-20 bg-slate-50 rounded-2xl overflow-hidden flex-shrink-0 border border-slate-100">
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-grow">
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold text-slate-900 leading-tight text-sm">{item.name}</h3>
                      <button onClick={() => onRemove(item.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                        <X size={16} />
                      </button>
                    </div>
                    <p className="text-indigo-600 font-black text-sm my-1">{formatPrice(item.price)}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center bg-slate-50 rounded-lg p-1 border border-slate-100">
                        <button onClick={() => onUpdateQuantity(item.id, -1)} className="p-1 hover:bg-white rounded transition-all"><Minus size={14} /></button>
                        <span className="w-8 text-center text-xs font-bold">{item.quantity}</span>
                        <button onClick={() => onUpdateQuantity(item.id, 1)} className="p-1 hover:bg-white rounded transition-all"><Plus size={14} /></button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && step === 'cart' && (
          <div className="p-6 bg-slate-50 border-t border-slate-100 space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-slate-500 text-sm">
                <span>Subtotal</span>
                <span className="font-bold text-slate-900">{formatPrice(total)}</span>
              </div>
              <div className="flex justify-between text-2xl font-black text-slate-900 pt-3 border-t border-slate-200">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            <button
              onClick={() => setStep('shipping')}
              className="w-full bg-slate-900 text-white h-14 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-indigo-600 transition-all shadow-xl text-base group"
            >
              Checkout (Cash on Delivery)
              <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </button>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={`https://wa.me/${SELLER_CONTACT.whatsappNumber}?text=${encodeURIComponent(buildOrderSummaryText())}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
              >
                <MessageCircle size={15} /> WhatsApp Seller
              </a>
              <a
                href={`mailto:${SELLER_CONTACT.email}?subject=${encodeURIComponent('New Nexota Order')}&body=${encodeURIComponent(buildOrderSummaryText())}`}
                className="h-11 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
              >
                <Mail size={15} className="text-indigo-600" /> Email Seller
              </a>
            </div>

            <div className="flex items-center justify-center gap-3 pt-1 text-[10px] text-emerald-700 font-bold uppercase tracking-widest">
              <DollarSign size={13} /> Cash on Delivery Only • Call {SELLER_CONTACT.phoneRaw}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartModal;
