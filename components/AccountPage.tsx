import React, { useState, useEffect } from 'react';
import { User, Order } from '../types';
import { fetchOrders, syncUserProfile } from '../services/firebase';
import { useCurrency } from '../src/context/CurrencyContext';
import {
  User as UserIcon, LogOut, ChevronRight, Edit3,
  ShoppingBag, Save, X, ShieldCheck, MapPin, Package, Phone, Mail
} from 'lucide-react';
import { SELLER_CONTACT } from '../constants';

interface AccountPageProps {
  user: User;
  isAdmin: boolean;
  onNavigate: (view: any) => void;
  onLogout: () => void;
  onRefreshUser: () => void;
  onOpenLogin: () => void;
}

const AccountPage: React.FC<AccountPageProps> = ({ user, isAdmin, onNavigate, onLogout, onRefreshUser, onOpenLogin }) => {
  const { formatPrice } = useCurrency();
  const [activeTab, setActiveTab] = useState<'profile' | 'orders'>('profile');
  const [orders, setOrders] = useState<Order[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editPhone, setEditPhone] = useState(user.phone || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setEditName(user.name);
    setEditPhone(user.phone || '');
  }, [user]);

  useEffect(() => {
    const loadOrders = async () => {
      if (user.isLoggedIn) {
        const allOrders = await fetchOrders();
        setOrders(allOrders.filter(o => o.userId === user.id));
      }
    };
    loadOrders();
  }, [user]);

  const handleUpdateProfile = async () => {
    setSaving(true);
    await syncUserProfile(user.id, { name: editName, phone: editPhone });
    await onRefreshUser();
    setSaving(false);
    setIsEditing(false);
  };

  if (!user.isLoggedIn) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center animate-fade-in">
        <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center text-slate-400 mb-6">
          <UserIcon size={40} />
        </div>
        <h2 className="text-3xl font-black text-slate-900 mb-3 uppercase italic">Sign In to Your Account</h2>
        <p className="text-slate-500 mb-8 max-w-sm font-medium">
          Sign in to track your Cash on Delivery orders or access Admin Inventory Management.
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <button onClick={onOpenLogin} className="bg-slate-900 text-white px-10 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-xl">
            Sign In / Register
          </button>
          <button onClick={() => onNavigate('home')} className="bg-slate-100 text-slate-700 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all">
            Back to Store
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 py-12 md:py-16 animate-fade-in">
      <div className="rounded-[40px] p-8 md:p-14 mb-10 relative overflow-hidden shadow-2xl bg-slate-900 text-white">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/15 blur-[100px] -translate-y-1/2 translate-x-1/2" />
        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start justify-between gap-8">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="w-24 h-24 bg-indigo-600 text-white rounded-3xl flex items-center justify-center font-black text-4xl italic shadow-2xl">
              {(user.name || 'U').charAt(0)}
            </div>
            <div className="text-center md:text-left">
              <h1 className="text-3xl md:text-4xl font-black tracking-tighter uppercase italic mb-1">
                {user.name || 'Customer'}
              </h1>
              <p className="text-slate-400 font-medium mb-3">{user.email}</p>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${isAdmin ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-300'}`}>
                <ShieldCheck size={12} /> {isAdmin ? 'Store Administrator' : 'Customer Account'}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3 w-full md:w-auto">
            {isAdmin && (
              <button
                onClick={() => onNavigate('admin')}
                className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-lg"
              >
                <ShieldCheck size={16} /> Open Admin Inventory
              </button>
            )}
            <button onClick={onLogout} className="px-6 py-3 bg-red-500/15 hover:bg-red-500/25 text-red-300 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all">
              <LogOut size={16} /> Sign Out
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-3 space-y-2">
          {[
            { id: 'profile', icon: UserIcon, label: 'My Profile' },
            { id: 'orders', icon: ShoppingBag, label: 'My Orders' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${
                activeTab === tab.id ? 'bg-indigo-600 text-white shadow-xl' : 'bg-white text-slate-500 hover:bg-slate-50 border border-slate-100'
              }`}
            >
              <tab.icon size={18} /> {tab.label}
            </button>
          ))}

          {isAdmin && (
            <button
              onClick={() => onNavigate('admin')}
              className="w-full flex items-center justify-between px-6 py-4 rounded-2xl text-xs font-black uppercase tracking-widest bg-slate-900 text-white shadow-lg mt-4"
            >
              <div className="flex items-center gap-3"><ShieldCheck size={16} /> Admin Inventory</div>
              <ChevronRight size={14} />
            </button>
          )}

          <div className="mt-6 p-5 bg-white rounded-3xl border border-slate-100 space-y-3">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Seller Direct Support</p>
            <a href={`tel:${SELLER_CONTACT.phoneRaw}`} className="flex items-center gap-2 text-xs font-bold text-slate-800 hover:text-emerald-600">
              <Phone size={14} className="text-emerald-600" /> {SELLER_CONTACT.phoneRaw}
            </a>
            <a href={`mailto:${SELLER_CONTACT.email}`} className="flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-indigo-600 break-all">
              <Mail size={14} className="text-indigo-600 shrink-0" /> {SELLER_CONTACT.email}
            </a>
          </div>
        </div>

        <div className="lg:col-span-9">
          {activeTab === 'profile' && (
            <div className="bg-white p-8 md:p-10 rounded-[36px] border border-slate-100 shadow-sm">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-black text-slate-900 uppercase italic">Profile Details</h3>
                {!isEditing ? (
                  <button onClick={() => setIsEditing(true)} className="flex items-center gap-2 text-indigo-600 font-black uppercase text-[10px] tracking-widest">
                    <Edit3 size={14} /> Edit Profile
                  </button>
                ) : (
                  <div className="flex gap-4">
                    <button onClick={handleUpdateProfile} disabled={saving} className="text-emerald-600 font-black uppercase text-[10px] flex items-center gap-1"><Save size={14} /> Save</button>
                    <button onClick={() => { setIsEditing(false); setEditName(user.name); setEditPhone(user.phone || ''); }} className="text-slate-400 font-black uppercase text-[10px] flex items-center gap-1"><X size={14} /> Cancel</button>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Full Name</label>
                  {isEditing ? (
                    <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-slate-50 border border-indigo-200 rounded-2xl p-4 text-sm font-bold" />
                  ) : (
                    <div className="w-full bg-slate-50 rounded-2xl p-4 text-sm font-bold">{user.name}</div>
                  )}
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Email</label>
                  <div className="w-full bg-slate-50 rounded-2xl p-4 text-sm font-bold text-slate-500">{user.email}</div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Phone Number</label>
                  {isEditing ? (
                    <input type="tel" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="+256..." className="w-full bg-slate-50 border border-indigo-200 rounded-2xl p-4 text-sm font-bold" />
                  ) : (
                    <div className="w-full bg-slate-50 rounded-2xl p-4 text-sm font-bold text-slate-600">{user.phone || 'Not set'}</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-6">
              {orders.length === 0 ? (
                <div className="bg-white p-16 rounded-[36px] text-center border border-dashed border-slate-200">
                  <Package size={48} className="text-slate-200 mx-auto mb-4" />
                  <p className="text-slate-500 font-bold">No orders placed yet.</p>
                </div>
              ) : (
                orders.map(order => (
                  <div key={order.id} className="bg-white p-8 rounded-[36px] border border-slate-100 shadow-sm">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                      <div>
                        <p className="text-sm font-black">Order #{order.id.slice(-6).toUpperCase()}</p>
                        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">{new Date(order.timestamp).toLocaleString()}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase ${
                          order.status === 'delivered' ? 'bg-emerald-50 text-emerald-600' :
                          order.status === 'shipped' ? 'bg-blue-50 text-blue-600' :
                          'bg-indigo-50 text-indigo-600'
                        }`}>
                          {order.status}
                        </span>
                        <span className="px-4 py-1.5 rounded-full text-[10px] font-black uppercase bg-amber-50 text-amber-700">Cash on Delivery</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div className="space-y-3">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Items</h4>
                        {order.items.map((item, i) => (
                          <div key={i} className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-slate-50 rounded-xl overflow-hidden border border-slate-100">
                              <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                            </div>
                            <div className="flex-grow">
                              <p className="text-xs font-bold text-slate-900">{item.name}</p>
                              <p className="text-[10px] text-slate-400">Qty: {item.quantity}</p>
                            </div>
                            <span className="text-xs font-black text-indigo-600">{formatPrice(item.price * item.quantity)}</span>
                          </div>
                        ))}
                      </div>

                      <div className="bg-slate-50 p-5 rounded-3xl space-y-2 border border-slate-100">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Delivery Info</h4>
                        {order.trackingNumber && (
                          <p className="text-xs font-bold text-indigo-600 font-mono">Tracking: {order.trackingNumber}</p>
                        )}
                        {order.shippingAddress && (
                          <div className="flex items-start gap-2 pt-1">
                            <MapPin size={14} className="text-indigo-500 mt-0.5 shrink-0" />
                            <div className="text-xs text-slate-600">
                              <p className="font-bold text-slate-900">{order.shippingAddress.fullName}</p>
                              <p>{order.shippingAddress.address}, {order.shippingAddress.city}</p>
                              <p>{order.shippingAddress.phone}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                      <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Total Due on Delivery</span>
                      <span className="text-xl font-black text-slate-900">{formatPrice(order.total)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AccountPage;