import React, { useState, useEffect, useMemo } from 'react';
import { Order, User } from '../types';
import { fetchOrders } from '../services/firebase';
import { useCurrency } from '../src/context/CurrencyContext';
import { SELLER_CONTACT } from '../constants';
import {
  ChevronLeft, Search, Package, Truck, CheckCircle2, Clock,
  Phone, MessageCircle, MapPin, ShieldCheck
} from 'lucide-react';

interface OrderTrackerPageProps {
  user: User;
  onBack: () => void;
}

const LOCAL_ORDERS_KEY = 'nexota_recent_orders';

export const saveLocalCustomerOrder = (order: Order) => {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    const existing: Order[] = raw ? JSON.parse(raw) : [];
    const updated = [order, ...existing.filter(o => o.id !== order.id)].slice(0, 20);
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
};

const getLocalCustomerOrders = (): Order[] => {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const OrderTrackerPage: React.FC<OrderTrackerPageProps> = ({ user, onBack }) => {
  const { formatPrice } = useCurrency();
  const [query, setQuery] = useState('');
  const [orders, setOrders] = useState<Order[]>(() => getLocalCustomerOrders());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const syncRemoteOrders = async () => {
      if (!user.isLoggedIn) return;
      setLoading(true);
      try {
        const remote = await fetchOrders();
        const mine = remote.filter(o => o.userId === user.id);
        const mergedMap = new Map<string, Order>();
        for (const o of getLocalCustomerOrders()) mergedMap.set(o.id, o);
        for (const o of mine) mergedMap.set(o.id, o);
        setOrders(
          Array.from(mergedMap.values()).sort(
            (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          )
        );
      } finally {
        setLoading(false);
      }
    };
    syncRemoteOrders();
  }, [user.isLoggedIn, user.id]);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      o =>
        o.id.toLowerCase().includes(q) ||
        (o.trackingNumber || '').toLowerCase().includes(q) ||
        (o.customerPhone || o.shippingAddress?.phone || '').toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q)
    );
  }, [orders, query]);

  const steps: Array<{ key: Order['status']; label: string }> = [
    { key: 'pending', label: 'Order Placed' },
    { key: 'processing', label: 'Preparing' },
    { key: 'shipped', label: 'On the Way' },
    { key: 'delivered', label: 'Delivered' },
  ];

  const getStepIndex = (status: Order['status']) => {
    if (status === 'cancelled') return -1;
    const idx = steps.findIndex(s => s.key === status);
    return idx === -1 ? 0 : idx;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 md:py-14 animate-fade-in">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-400 hover:text-indigo-600 font-bold text-xs uppercase tracking-wider mb-8 transition-colors"
      >
        <ChevronLeft size={16} /> Back to Store
      </button>

      <div className="bg-slate-900 text-white rounded-3xl p-7 md:p-10 mb-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded-full text-[10px] font-bold uppercase tracking-wider mb-3">
              <Truck size={13} /> Cash on Delivery Order Tracker
            </span>
            <h1 className="text-2xl md:text-4xl font-black tracking-tight">Track Your Order</h1>
            <p className="text-slate-300 text-sm mt-1">
              View recent Cash on Delivery orders or search by Tracking ID (e.g. NX-...) or phone number.
            </p>
          </div>
          <a
            href={`https://wa.me/${SELLER_CONTACT.whatsappNumber}?text=${encodeURIComponent(
              'Hello Nexota, I would like an update on my order.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shrink-0"
          >
            <MessageCircle size={16} /> Ask Seller on WhatsApp
          </a>
        </div>

        <div className="mt-6 flex items-center bg-white/10 border border-white/15 rounded-2xl px-4 py-3">
          <Search size={18} className="text-slate-400 mr-3 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter Tracking Code (NX-...), Order ID, or Phone..."
            className="w-full bg-transparent text-white placeholder:text-slate-400 outline-none text-sm font-medium"
          />
        </div>
      </div>

      {loading && orders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-14 text-center text-slate-500 text-sm">
          Syncing your orders...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-14 text-center space-y-4">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto text-slate-400">
            <Package size={30} />
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            {query ? 'No matching order found on this device' : 'No recent orders yet'}
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Orders placed from another device can be checked anytime directly with our seller at{' '}
            <a href={`tel:${SELLER_CONTACT.phoneRaw}`} className="font-bold text-indigo-600 underline">
              {SELLER_CONTACT.phoneRaw}
            </a>.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <a
              href={`tel:${SELLER_CONTACT.phoneRaw}`}
              className="px-5 py-3 bg-slate-900 text-white rounded-xl font-bold text-xs flex items-center gap-2"
            >
              <Phone size={15} /> Call {SELLER_CONTACT.phoneRaw}
            </a>
            <button
              onClick={onBack}
              className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs"
            >
              Browse Products
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredOrders.map(order => {
            const stepIdx = getStepIndex(order.status);
            const trackingLabel = order.trackingNumber || `NX-${order.id.slice(-8).toUpperCase()}`;

            return (
              <div key={order.id} className="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-base font-black text-slate-900 font-mono">{trackingLabel}</span>
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                        order.status === 'delivered'
                          ? 'bg-emerald-50 text-emerald-700'
                          : order.status === 'cancelled'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-indigo-50 text-indigo-700'
                      }`}>
                        {order.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                      <Clock size={12} /> Placed on {new Date(order.timestamp).toLocaleString()}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-[10px] font-bold uppercase text-slate-400">Cash on Delivery Total</p>
                    <p className="text-xl font-black text-slate-900">{formatPrice(order.total)}</p>
                  </div>
                </div>

                {/* Delivery Progress Timeline */}
                {order.status !== 'cancelled' && (
                  <div className="grid grid-cols-4 gap-2">
                    {steps.map((s, idx) => {
                      const done = idx <= stepIdx;
                      return (
                        <div key={s.key} className="space-y-1.5">
                          <div className={`h-2 rounded-full transition-colors ${done ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                          <p className={`text-[10px] font-bold ${done ? 'text-slate-900' : 'text-slate-400'}`}>
                            {s.label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2.5">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Items Ordered</p>
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl">
                        <img src={item.image} alt={item.name} className="w-11 h-11 rounded-lg object-cover bg-white shrink-0" />
                        <div className="min-w-0 flex-grow">
                          <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                          <p className="text-[11px] text-slate-500">Qty: {item.quantity}</p>
                        </div>
                        <span className="text-xs font-black text-indigo-600 shrink-0">
                          {formatPrice(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-4 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                        <MapPin size={12} className="text-indigo-600" /> Delivery Details
                      </p>
                      <p className="text-sm font-bold text-slate-900">{order.customerName}</p>
                      {order.shippingAddress && (
                        <p className="text-xs text-slate-600">
                          {order.shippingAddress.address}, {order.shippingAddress.city}
                        </p>
                      )}
                      <p className="text-xs text-slate-600">
                        {order.customerPhone || order.shippingAddress?.phone || 'No phone provided'}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200">
                      <a
                        href={`https://wa.me/${SELLER_CONTACT.whatsappNumber}?text=${encodeURIComponent(
                          `Hello Nexota, checking status for order ${trackingLabel} (${formatPrice(order.total)}).`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle size={14} /> WhatsApp Update
                      </a>
                      <a
                        href={`tel:${SELLER_CONTACT.phoneRaw}`}
                        className="py-2.5 px-3 bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5"
                      >
                        <Phone size={14} /> Call
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400">
        <CheckCircle2 size={14} className="text-emerald-500" />
        <span>Pay Cash on Delivery only when your item arrives • Seller: {SELLER_CONTACT.phoneRaw}</span>
      </div>
    </div>
  );
};

export default OrderTrackerPage;
