import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Product, Order, AnalyticsData, SupportMessage, CloudBackupSnapshot, InventoryLog, PromotionCard } from '../types';
import {
  fetchOrders, updateOrderStatus, calculateAnalytics,
  fetchShippingRates, updateShippingRate, deleteShippingRate,
  listenToSupportMessages, sendSupportMessage, updateMessageStatus,
  createAdminProduct, updateAdminProduct, deleteAdminProduct, deleteAllAdminProducts,
  createCloudBackupSnapshot, fetchCloudBackups, fetchLatestCloudBackup,
  restoreFromCloudBackup, restoreFromBackupPayload, deleteCloudBackup, fetchInventoryLogs,
  createPromotionCard, updatePromotionCard, deletePromotionCard
} from '../services/firebase';
import SectionLoader from './SectionLoader';
import AdminProductModal from './AdminProductModal';
import AdminPromotionModal from './AdminPromotionModal';
import { formatUGX } from '../src/context/CurrencyContext';
import {
  X, Edit3, Banknote, TrendingUp, ShoppingBag,
  Package, Truck, Plus, Trash2, MapPin, MessageSquare, Send, Cloud, Download,
  Upload, RotateCcw, Search, Minus, CheckCircle2, Database, History, ShieldAlert,
  Phone, MessageCircle, Flame, Tag
} from 'lucide-react';
import { SELLER_CONTACT } from '../constants';

interface AdminPanelProps {
  products: Product[];
  promotions?: PromotionCard[];
  adminEmail: string;
  onClose: () => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ products, promotions = [], adminEmail, onClose }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'inventory' | 'promotions' | 'backups' | 'orders' | 'logistics' | 'support'>('inventory');
  const [orders, setOrders] = useState<Order[]>([]);
  const [shippingRates, setShippingRates] = useState<Record<string, number>>({});
  const [supportMessages, setSupportMessages] = useState<SupportMessage[]>([]);
  const [backups, setBackups] = useState<CloudBackupSnapshot[]>([]);
  const [latestBackup, setLatestBackup] = useState<CloudBackupSnapshot | null>(null);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>([]);

  const [selectedUserChat, setSelectedUserChat] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [newDistrict, setNewDistrict] = useState('');
  const [newCost, setNewCost] = useState('');
  const [backupNote, setBackupNote] = useState('');
  const [inventorySearch, setInventorySearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | Order['status']>('all');

  const [loading, setLoading] = useState(true);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<PromotionCard | null>(null);

  const [analytics, setAnalytics] = useState<AnalyticsData>({
    totalRevenue: 0,
    totalProfit: 0,
    activeOrders: 0,
    totalProducts: 0,
    totalStockUnits: 0,
    lowStockCount: 0,
  });

  const scrollRef = useRef<HTMLDivElement>(null);

  const notifyStatus = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const loadAdminData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [fetchedOrders, fetchedStats, fetchedRates, fetchedBackups, latestBk, logs] = await Promise.all([
        fetchOrders(),
        calculateAnalytics(products),
        fetchShippingRates(),
        fetchCloudBackups(),
        fetchLatestCloudBackup(),
        fetchInventoryLogs(),
      ]);
      setOrders(fetchedOrders);
      setAnalytics(fetchedStats);
      setShippingRates(fetchedRates);
      setBackups(fetchedBackups);
      setLatestBackup(latestBk);
      setInventoryLogs(logs.slice(0, 30));
    } catch (e) {
      console.error('Admin data load error:', e);
      setError('Unable to sync with Firebase database. Please check your admin permissions and connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
    const unsubscribeSupport = listenToSupportMessages((messages) => {
      setSupportMessages(messages);
    });
    return () => unsubscribeSupport();
  }, []);

  useEffect(() => {
    calculateAnalytics(products).then(setAnalytics);
  }, [products]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [selectedUserChat, supportMessages]);

  const filteredInventory = useMemo(() => {
    const q = inventorySearch.toLowerCase().trim();
    return products.filter(p => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q);
      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'low' && p.stock > 0 && p.stock <= 5) ||
        (stockFilter === 'out' && p.stock <= 0);
      return matchesSearch && matchesStock;
    });
  }, [products, inventorySearch, stockFilter]);

  const lowStockProducts = useMemo(() => products.filter(p => p.stock <= 5), [products]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'all') return orders;
    return orders.filter(o => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  const handleProductSubmit = async (data: Omit<Product, 'id'>, existingId?: string) => {
    if (existingId) {
      const ok = await updateAdminProduct(existingId, { ...data, id: existingId });
      if (ok) {
        notifyStatus(`Updated "${data.name}" and synced cloud backup.`);
      } else {
        setError('Failed to update product in Firebase.');
      }
    } else {
      const created = await createAdminProduct(data);
      if (created) {
        notifyStatus(`Published "${created.name}" and backed up to cloud.`);
      } else {
        setError('Failed to create product in Firebase. Ensure you are signed in as Admin.');
      }
    }
    const [latestBk, logs] = await Promise.all([fetchLatestCloudBackup(), fetchInventoryLogs()]);
    setLatestBackup(latestBk);
    setInventoryLogs(logs.slice(0, 30));
  };

  const handleQuickStockAdjust = async (product: Product, delta: number) => {
    const nextStock = Math.max(0, (Number(product.stock) || 0) + delta);
    await updateAdminProduct(product.id, { ...product, stock: nextStock });
    notifyStatus(`Stock for "${product.name}" set to ${nextStock} units.`);
  };

  const handleToggleProductHot = async (product: Product) => {
    const nextHot = !product.isHot;
    await updateAdminProduct(product.id, { ...product, isHot: nextHot });
    notifyStatus(nextHot ? `"${product.name}" pinned to Hot Products.` : `"${product.name}" unpinned from manual Hot Picks.`);
  };

  const handlePromoSubmit = async (data: Omit<PromotionCard, 'id' | 'createdAt'>, existingId?: string) => {
    if (existingId && editingPromo) {
      const ok = await updatePromotionCard(existingId, { ...editingPromo, ...data, id: existingId });
      if (ok) notifyStatus(`Updated promotion card "${data.title}".`);
      else setError('Failed to update promotion card.');
    } else {
      const created = await createPromotionCard(data);
      if (created) notifyStatus(`Published hot promotion card "${created.title}".`);
      else setError('Failed to create promotion card.');
    }
  };

  const handleTogglePromoActive = async (promo: PromotionCard) => {
    const ok = await updatePromotionCard(promo.id, { ...promo, active: !promo.active });
    if (ok) notifyStatus(`Promotion "${promo.title}" ${!promo.active ? 'activated' : 'paused'}.`);
  };

  const handleDeletePromo = async (promo: PromotionCard) => {
    if (!confirm(`Remove promotion card "${promo.title}"?`)) return;
    if (await deletePromotionCard(promo.id)) {
      notifyStatus(`Removed promotion card "${promo.title}".`);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!confirm(`Delete "${product.name}"? A pre-delete cloud backup snapshot will be saved automatically.`)) return;
    const ok = await deleteAdminProduct(product.id, product.name);
    if (ok) {
      notifyStatus(`Deleted "${product.name}". Pre-delete snapshot saved in Cloud Backups.`);
      const [fetchedBackups, logs] = await Promise.all([fetchCloudBackups(), fetchInventoryLogs()]);
      setBackups(fetchedBackups);
      setInventoryLogs(logs.slice(0, 30));
    }
  };

  const handleClearCatalog = async () => {
    if (!confirm('Remove ALL products from the store? A cloud backup snapshot will be created before clearing.')) return;
    if (await deleteAllAdminProducts()) {
      notifyStatus('Catalog cleared. Safety snapshot saved to Cloud Backups.');
      const fetchedBackups = await fetchCloudBackups();
      setBackups(fetchedBackups);
    }
  };

  const handleCreateBackup = async () => {
    setIsBackingUp(true);
    try {
      const snapshot = await createCloudBackupSnapshot(
        backupNote.trim() || `Manual Backup (${new Date().toLocaleDateString()})`,
        adminEmail,
        true
      );
      if (snapshot) {
        setBackupNote('');
        notifyStatus(`Cloud backup snapshot saved (${snapshot.productCount} products).`);
        const [fetchedBackups, logs] = await Promise.all([fetchCloudBackups(), fetchInventoryLogs()]);
        setBackups(fetchedBackups);
        setLatestBackup(snapshot);
        setInventoryLogs(logs.slice(0, 30));
      } else {
        setError('Cloud backup failed. Check Firebase connection.');
      }
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleRestoreSnapshot = async (snapshot: CloudBackupSnapshot) => {
    if (!confirm(`Restore inventory to "${snapshot.note}" (${snapshot.productCount} products)? This will replace current products.`)) return;
    setIsBackingUp(true);
    try {
      if (await restoreFromCloudBackup(snapshot, adminEmail)) {
        notifyStatus(`Restored ${snapshot.productCount} products from cloud backup.`);
        const logs = await fetchInventoryLogs();
        setInventoryLogs(logs.slice(0, 30));
      } else {
        setError('Restore failed.');
      }
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleDeleteSnapshot = async (id: string) => {
    if (!confirm('Delete this backup snapshot?')) return;
    if (await deleteCloudBackup(id)) {
      setBackups(prev => prev.filter(b => b.id !== id));
    }
  };

  const handleDownloadJsonBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      store: 'Nexota Uganda',
      products,
      shippingRates,
      orders,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexota-cloud-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notifyStatus('Downloaded full disaster-recovery JSON backup.');
  };

  const handleImportJsonBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        const importedProducts: Product[] = Array.isArray(parsed) ? parsed : parsed.products;
        if (!Array.isArray(importedProducts)) {
          alert('Invalid backup file format.');
          return;
        }
        if (!confirm(`Import ${importedProducts.length} products from JSON backup?`)) return;
        const ok = await restoreFromBackupPayload(importedProducts, parsed.shippingRates, adminEmail);
        if (ok) {
          notifyStatus(`Restored ${importedProducts.length} products from JSON file.`);
          loadAdminData();
        }
      } catch {
        alert('Could not parse JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportOrdersCsv = () => {
    const headers = ['Order ID', 'Date', 'Customer', 'Phone', 'Address', 'Status', 'Total (UGX)'];
    const rows = orders.map(o => [
      `NX-${o.id.slice(-8).toUpperCase()}`,
      new Date(o.timestamp).toISOString(),
      `"${(o.customerName || '').replace(/"/g, '""')}"`,
      `"${o.customerPhone || o.shippingAddress?.phone || ''}"`,
      `"${o.shippingAddress ? `${o.shippingAddress.address}, ${o.shippingAddress.city}` : ''}"`,
      o.status,
      Math.round(o.total).toString(),
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexota-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleStatusChange = async (orderId: string, status: Order['status']) => {
    if (await updateOrderStatus(orderId, status)) {
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
    }
  };

  const handleAddRate = async () => {
    if (!newDistrict.trim() || !newCost) return;
    const costNum = parseFloat(newCost);
    if (isNaN(costNum)) return;
    if (await updateShippingRate(newDistrict.trim(), costNum)) {
      setShippingRates(prev => ({ ...prev, [newDistrict.trim()]: costNum }));
      setNewDistrict('');
      setNewCost('');
    }
  };

  const handleDeleteRate = async (district: string) => {
    if (await deleteShippingRate(district)) {
      const updated = { ...shippingRates };
      delete updated[district];
      setShippingRates(updated);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedUserChat) return;
    const lastMsg = supportMessages.find(m => m.userId === selectedUserChat);
    if (!lastMsg) return;
    await sendSupportMessage({
      userId: selectedUserChat,
      userName: lastMsg.userName,
      userEmail: lastMsg.userEmail,
      message: replyText.trim(),
      isAdmin: true,
    });
    setReplyText('');
  };

  const unreadMessagesCount = supportMessages.filter(m => m.status === 'unread' && !m.isAdmin).length;
  const userChats = Array.from(new Set(supportMessages.map(m => m.userId))).map(userId => {
    const userMsgs = supportMessages.filter(m => m.userId === userId);
    const lastMsg = userMsgs[userMsgs.length - 1];
    const unreadCount = userMsgs.filter(m => m.status === 'unread' && !m.isAdmin).length;
    return { userId, lastMsg, unreadCount };
  });

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-10 animate-fade-in cyber-grid min-h-screen">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between mb-10 gap-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-slate-900 flex items-center gap-4 italic uppercase">
            <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center italic shadow-xl shadow-indigo-200">N</div>
            Admin Inventory & Cloud Vault
          </h1>
          <p className="text-slate-500 text-sm font-medium ml-16 -mt-1">
            Signed in as {adminEmail} • Firebase Real-Time Sync & Cloud Backup Active
          </p>
        </div>

        <div className="w-full lg:w-auto overflow-x-auto no-scrollbar">
          <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200 min-w-max">
            {([
              { id: 'inventory', label: `Inventory (${products.length})` },
              { id: 'promotions', label: `Hot Promos (${promotions.length})` },
              { id: 'backups', label: `Cloud Backup (${backups.length})` },
              { id: 'overview', label: 'Analytics' },
              { id: 'orders', label: `Orders (${orders.length})` },
              { id: 'logistics', label: 'Delivery Rates' },
              { id: 'support', label: 'Messages' },
            ] as const).map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all relative whitespace-nowrap ${
                  activeTab === tab.id ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab.id === 'support' && unreadMessagesCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white text-[9px] flex items-center justify-center rounded-full border-2 border-white">
                    {unreadMessagesCount}
                  </span>
                )}
                {tab.label}
              </button>
            ))}
            <button onClick={onClose} className="p-2.5 ml-2 text-slate-400 hover:text-red-500 transition-colors shrink-0" aria-label="Close Admin Panel">
              <X size={20} />
            </button>
          </div>
        </div>
      </div>

      {statusMessage && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-700 animate-slide-up">
          <CheckCircle2 size={20} />
          <p className="text-xs font-black uppercase tracking-wider">{statusMessage}</p>
        </div>
      )}

      {error && (
        <div className="mb-6 p-5 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-4 text-red-600">
          <ShieldAlert size={22} />
          <p className="text-xs font-bold uppercase tracking-wider">{error}</p>
          <button onClick={loadAdminData} className="ml-auto px-4 py-2 bg-red-600 text-white rounded-xl text-[10px] font-black uppercase">Retry</button>
        </div>
      )}

      {loading ? (
        <SectionLoader message="Loading Inventory & Cloud Backups..." />
      ) : (
        <>
          {/* INVENTORY MANAGEMENT TAB */}
          {activeTab === 'inventory' && (
            <div className="space-y-6 animate-slide-up">
              <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center">
                <div className="flex flex-col sm:flex-row gap-3 flex-grow">
                  <div className="flex items-center bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 flex-grow max-w-md">
                    <Search size={18} className="text-slate-400 mr-2" />
                    <input
                      type="text"
                      value={inventorySearch}
                      onChange={(e) => setInventorySearch(e.target.value)}
                      placeholder="Search inventory by name, SKU, or category..."
                      className="bg-transparent outline-none text-sm font-medium w-full"
                    />
                  </div>
                  <div className="flex bg-slate-100 p-1 rounded-2xl">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'low', label: 'Low Stock' },
                      { id: 'out', label: 'Out of Stock' },
                    ].map(f => (
                      <button
                        key={f.id}
                        onClick={() => setStockFilter(f.id as any)}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider ${
                          stockFilter === f.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  {products.length > 0 && (
                    <button
                      onClick={handleClearCatalog}
                      className="px-5 py-3.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all"
                    >
                      Clear All
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setEditingProduct(null);
                      setIsProductModalOpen(true);
                    }}
                    className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black uppercase text-xs tracking-widest flex items-center gap-2 shadow-xl shadow-indigo-200 transition-all"
                  >
                    <Plus size={18} /> Add New Product
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <div className="lg:col-span-3 bg-white rounded-[36px] border border-slate-100 shadow-sm overflow-hidden">
                  <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                    <h2 className="font-black text-slate-900 uppercase tracking-widest text-xs">
                      Admin Product Catalog ({filteredInventory.length})
                    </h2>
                    <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                      Firebase Synced
                    </span>
                  </div>

                  {filteredInventory.length === 0 ? (
                    <div className="p-16 text-center">
                      <Package size={48} className="text-slate-200 mx-auto mb-4" />
                      <h3 className="text-xl font-black text-slate-800 mb-2">No Products in Store</h3>
                      <p className="text-slate-500 text-sm mb-6">
                        Only products added by you (the admin) appear on Nexota. Click below to add your first product or restore from a cloud backup.
                      </p>
                      <button
                        onClick={() => {
                          setEditingProduct(null);
                          setIsProductModalOpen(true);
                        }}
                        className="px-6 py-3.5 bg-slate-900 text-white rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-indigo-600 transition-all"
                      >
                        + Add First Product
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {filteredInventory.map(product => (
                        <div key={product.id} className="p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-all">
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="relative shrink-0">
                              <img src={product.image} alt={product.name} className="w-16 h-16 rounded-2xl object-cover border border-slate-100 bg-slate-50" />
                              {product.images && product.images.length > 1 && (
                                <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 bg-slate-900 text-white text-[9px] font-black rounded-md">
                                  +{product.images.length - 1}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-black text-slate-900 text-base truncate">{product.name}</h3>
                                {product.isHot && (
                                  <span className="px-2 py-0.5 bg-rose-100 text-rose-700 text-[9px] font-black uppercase rounded-md inline-flex items-center gap-0.5">
                                    <Flame size={10} /> Hot
                                  </span>
                                )}
                                {product.sector === 'art' && (
                                  <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-[9px] font-black uppercase rounded-md">Art</span>
                                )}
                              </div>
                              <p className="text-xs font-bold text-indigo-600 mt-0.5">
                                {formatUGX(product.price)}{' '}
                                {product.originalPrice && product.originalPrice > product.price && (
                                  <span className="text-slate-400 line-through font-normal mr-1">{formatUGX(product.originalPrice)}</span>
                                )}
                                <span className="text-slate-400 font-medium">
                                  {product.costPrice > 0 ? `• Cost: ${formatUGX(product.costPrice)} ` : ''}• {product.category}
                                </span>
                              </p>
                              <p className="text-[10px] font-mono text-slate-400 mt-0.5">SKU: {product.sku || product.id}</p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                            <div className="flex items-center gap-2 bg-slate-100 rounded-xl p-1">
                              <button
                                onClick={() => handleQuickStockAdjust(product, -1)}
                                className="p-1.5 hover:bg-white rounded-lg text-slate-600 transition-colors"
                                title="Decrease Stock"
                              >
                                <Minus size={14} />
                              </button>
                              <span className={`px-2 text-xs font-black tabular-nums ${
                                product.stock <= 0 ? 'text-red-600' : product.stock <= 5 ? 'text-amber-600' : 'text-slate-900'
                              }`}>
                                {product.stock} qty
                              </span>
                              <button
                                onClick={() => handleQuickStockAdjust(product, 1)}
                                className="p-1.5 hover:bg-white rounded-lg text-slate-600 transition-colors"
                                title="Increase Stock"
                              >
                                <Plus size={14} />
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleToggleProductHot(product)}
                                className={`p-2.5 rounded-xl transition-all ${
                                  product.isHot
                                    ? 'bg-rose-100 text-rose-600 hover:bg-rose-200'
                                    : 'bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-600'
                                }`}
                                title={product.isHot ? 'Unpin from Hot Products' : 'Pin to Hot Products'}
                              >
                                <Flame size={17} />
                              </button>
                              <button
                                onClick={() => {
                                  setEditingProduct(product);
                                  setIsProductModalOpen(true);
                                }}
                                className="p-2.5 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 rounded-xl transition-all"
                                title="Edit Product"
                              >
                                <Edit3 size={17} />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(product)}
                                className="p-2.5 bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 rounded-xl transition-all"
                                title="Delete Product"
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right Sidebar: Cloud Protection & Low Stock */}
                <div className="space-y-6">
                  <div className="bg-slate-900 p-7 rounded-[36px] text-white space-y-5 shadow-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 bg-emerald-500/20 text-emerald-400 rounded-2xl flex items-center justify-center">
                        <Cloud size={22} />
                      </div>
                      <div>
                        <h4 className="font-black text-sm uppercase tracking-tight">Cloud Backup Shield</h4>
                        <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest">Auto-Sync Active</p>
                      </div>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Saved Products</span>
                        <span className="font-black">{latestBackup?.productCount ?? products.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Total Stock</span>
                        <span className="font-black">{analytics.totalStockUnits} units</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Last Cloud Sync</span>
                        <span className="font-bold text-indigo-300">
                          {latestBackup ? new Date(latestBackup.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Ready'}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveTab('backups')}
                      className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all"
                    >
                      Manage Backups & Restore
                    </button>
                  </div>

                  <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm space-y-4">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      Low Stock Alerts ({lowStockProducts.length})
                    </h4>
                    {lowStockProducts.length === 0 ? (
                      <p className="text-xs text-slate-400 font-medium">All inventory levels are healthy.</p>
                    ) : (
                      <div className="space-y-2.5 max-h-60 overflow-y-auto">
                        {lowStockProducts.map(p => (
                          <div key={p.id} className="p-3 bg-amber-50 border border-amber-100 rounded-2xl flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-800 truncate">{p.name}</span>
                            <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md shrink-0 ${
                              p.stock <= 0 ? 'bg-red-100 text-red-700' : 'bg-amber-200 text-amber-800'
                            }`}>
                              {p.stock <= 0 ? 'Out' : `${p.stock} left`}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* HOT PROMOTION CARDS TAB */}
          {activeTab === 'promotions' && (
            <div className="space-y-6 animate-slide-up">
              <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900 uppercase italic flex items-center gap-2">
                    <Flame className="text-orange-500" size={22} /> Hot Promotion Cards
                  </h2>
                  <p className="text-slate-500 text-xs font-medium mt-1">
                    Add promotional deal cards to highlight weekend deals, rollbacks, or flash sales. Remove or pause them anytime.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingPromo(null);
                    setIsPromoModalOpen(true);
                  }}
                  className="px-6 py-3.5 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-black uppercase text-xs tracking-widest flex items-center gap-2 shadow-lg transition-all shrink-0"
                >
                  <Plus size={18} /> Add Promotion Card
                </button>
              </div>

              {promotions.length === 0 ? (
                <div className="bg-white rounded-[32px] border border-dashed border-slate-200 p-16 text-center">
                  <Tag size={44} className="text-slate-200 mx-auto mb-4" />
                  <h3 className="text-lg font-black text-slate-800 mb-2">No Hot Promotion Cards Active</h3>
                  <p className="text-slate-500 text-sm mb-6 max-w-md mx-auto">
                    Create custom promo cards with your own deals, photos, and discount badges — they appear instantly on the storefront.
                  </p>
                  <button
                    onClick={() => {
                      setEditingPromo(null);
                      setIsPromoModalOpen(true);
                    }}
                    className="px-6 py-3 bg-slate-900 text-white rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-orange-600 transition-colors"
                  >
                    + Create First Promotion Card
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {promotions.map(promo => (
                    <div key={promo.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 flex flex-col justify-between gap-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1.5">
                            <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700 text-[10px] font-black uppercase">
                              {promo.badgeText || 'HOT DEAL'}
                            </span>
                            {promo.discountLabel && (
                              <span className="px-2.5 py-0.5 rounded-full bg-yellow-100 text-amber-800 text-[10px] font-black uppercase">
                                {promo.discountLabel}
                              </span>
                            )}
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                              promo.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                            }`}>
                              {promo.active ? 'Live' : 'Paused'}
                            </span>
                          </div>
                          <h3 className="font-black text-slate-900 text-base">{promo.title}</h3>
                          {promo.subtitle && (
                            <p className="text-xs text-slate-500 mt-1 line-clamp-2">{promo.subtitle}</p>
                          )}
                        </div>
                        {promo.image && (
                          <img src={promo.image} alt={promo.title} className="w-16 h-16 rounded-2xl object-cover border border-slate-100 shrink-0" />
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <button
                          onClick={() => handleTogglePromoActive(promo)}
                          className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-colors ${
                            promo.active
                              ? 'bg-slate-100 text-slate-700 hover:bg-amber-50 hover:text-amber-700'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {promo.active ? 'Pause' : 'Activate'}
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setEditingPromo(promo);
                              setIsPromoModalOpen(true);
                            }}
                            className="p-2 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 rounded-xl transition-colors"
                            title="Edit Promotion Card"
                          >
                            <Edit3 size={16} />
                          </button>
                          <button
                            onClick={() => handleDeletePromo(promo)}
                            className="p-2 bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 rounded-xl transition-colors"
                            title="Remove Promotion Card"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CLOUD BACKUPS & DISASTER RECOVERY TAB */}
          {activeTab === 'backups' && (
            <div className="space-y-8 animate-slide-up">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-slate-900 text-white p-8 rounded-[40px] shadow-xl space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded-full text-[10px] font-black uppercase tracking-widest mb-3">
                        <Database size={12} /> Multi-Layer Disaster Recovery
                      </span>
                      <h2 className="text-2xl md:text-3xl font-black uppercase italic">Cloud Inventory Vault</h2>
                      <p className="text-slate-400 text-sm mt-1">
                        Every product change is automatically backed up in Firebase Cloud. Create named restore points or export an offline recovery file anytime.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={backupNote}
                      onChange={(e) => setBackupNote(e.target.value)}
                      placeholder="Snapshot label (e.g. December Stock Arrival)"
                      className="flex-grow bg-white/10 border border-white/15 rounded-2xl px-4 py-3.5 text-sm font-bold text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                    <button
                      disabled={isBackingUp}
                      onClick={handleCreateBackup}
                      className="px-6 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-2xl font-black uppercase text-xs tracking-widest flex items-center justify-center gap-2 transition-all disabled:opacity-50 shrink-0"
                    >
                      <Cloud size={18} />
                      {isBackingUp ? 'Backing Up...' : 'Create Cloud Snapshot'}
                    </button>
                  </div>
                </div>

                <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="text-lg font-black uppercase italic text-slate-900 mb-2">File Backup & Restore</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Download your entire inventory and order data as a portable JSON file, or restore from a saved file if you ever migrate or reset your site.
                    </p>
                  </div>
                  <div className="space-y-3">
                    <button
                      onClick={handleDownloadJsonBackup}
                      className="w-full py-3.5 bg-slate-900 hover:bg-indigo-600 text-white rounded-2xl font-black uppercase text-xs tracking-widest flex items-center justify-center gap-2 transition-all"
                    >
                      <Download size={16} /> Download JSON Backup
                    </button>
                    <label className="w-full py-3.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-2xl font-black uppercase text-xs tracking-widest flex items-center justify-center gap-2 cursor-pointer transition-all">
                      <Upload size={16} /> Restore From JSON File
                      <input type="file" accept=".json,application/json" onChange={handleImportJsonBackup} className="hidden" />
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Cloud Snapshot History */}
                <div className="bg-white rounded-[36px] border border-slate-100 shadow-sm overflow-hidden">
                  <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                    <h3 className="font-black text-xs uppercase tracking-widest text-slate-900 flex items-center gap-2">
                      <Cloud size={16} className="text-indigo-600" /> Cloud Snapshots ({backups.length})
                    </h3>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-[450px] overflow-y-auto">
                    {backups.length === 0 ? (
                      <div className="p-12 text-center text-slate-400 text-sm">
                        No manual snapshots yet. Click &quot;Create Cloud Snapshot&quot; above to save a restore point.
                      </div>
                    ) : (
                      backups.map(bk => (
                        <div key={bk.id} className="p-5 flex items-center justify-between gap-4 hover:bg-slate-50">
                          <div className="min-w-0">
                            <p className="font-black text-slate-900 text-sm truncate">{bk.note}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {new Date(bk.createdAt).toLocaleString()} • {bk.productCount} products ({bk.totalStockUnits} units)
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              disabled={isBackingUp}
                              onClick={() => handleRestoreSnapshot(bk)}
                              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5"
                            >
                              <RotateCcw size={13} /> Restore
                            </button>
                            <button
                              onClick={() => handleDeleteSnapshot(bk.id)}
                              className="p-2 text-slate-400 hover:text-red-500 rounded-xl"
                              title="Delete Snapshot"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Inventory Audit Logs */}
                <div className="bg-white rounded-[36px] border border-slate-100 shadow-sm overflow-hidden">
                  <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                    <h3 className="font-black text-xs uppercase tracking-widest text-slate-900 flex items-center gap-2">
                      <History size={16} className="text-indigo-600" /> Recent Inventory Activity
                    </h3>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-[450px] overflow-y-auto">
                    {inventoryLogs.length === 0 ? (
                      <div className="p-12 text-center text-slate-400 text-sm">No inventory activity recorded yet.</div>
                    ) : (
                      inventoryLogs.map(log => (
                        <div key={log.id} className="p-4 flex items-start justify-between gap-3">
                          <div>
                            <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-black uppercase mb-1 ${
                              log.action === 'delete' ? 'bg-red-100 text-red-700' :
                              log.action === 'restore' || log.action === 'backup' ? 'bg-emerald-100 text-emerald-700' :
                              'bg-indigo-100 text-indigo-700'
                            }`}>
                              {log.action}
                            </span>
                            <p className="text-xs font-bold text-slate-800">{log.details}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">{log.adminEmail}</p>
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* OVERVIEW ANALYTICS TAB */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-slide-up">
              <div className="bg-white p-7 rounded-[32px] border border-slate-100 shadow-sm">
                <div className="p-3.5 bg-indigo-50 text-indigo-600 rounded-2xl w-fit mb-5"><Banknote size={22} /></div>
                <h4 className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Total Order Value (UGX)</h4>
                <p className="text-2xl xl:text-3xl font-black text-slate-900">{formatUGX(analytics.totalRevenue)}</p>
              </div>
              <div className="bg-white p-7 rounded-[32px] border border-slate-100 shadow-sm">
                <div className="p-3.5 bg-emerald-50 text-emerald-600 rounded-2xl w-fit mb-5"><TrendingUp size={22} /></div>
                <h4 className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Estimated Profit (UGX)</h4>
                <p className="text-2xl xl:text-3xl font-black text-slate-900">{formatUGX(analytics.totalProfit)}</p>
              </div>
              <div className="bg-white p-7 rounded-[32px] border border-slate-100 shadow-sm">
                <div className="p-3.5 bg-orange-50 text-orange-600 rounded-2xl w-fit mb-5"><ShoppingBag size={22} /></div>
                <h4 className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Active COD Orders</h4>
                <p className="text-3xl font-black text-slate-900">{analytics.activeOrders}</p>
              </div>
              <div className="bg-slate-900 p-7 rounded-[32px] text-white">
                <div className="p-3.5 bg-white/10 text-emerald-400 rounded-2xl w-fit mb-5"><Package size={22} /></div>
                <h4 className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Live Inventory</h4>
                <p className="text-3xl font-black">{analytics.totalProducts} Items</p>
                <p className="text-xs text-slate-400 mt-1">{analytics.totalStockUnits} total units in stock</p>
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <div className="bg-white rounded-[36px] border border-slate-100 shadow-sm overflow-hidden animate-slide-up">
              <div className="p-8 border-b border-slate-100 flex flex-col gap-5">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <h3 className="text-2xl font-black text-slate-900 uppercase italic">Cash on Delivery Orders</h3>
                    <p className="text-slate-500 text-sm font-medium mt-1">Manage customer orders, dispatch updates, and delivery statuses.</p>
                  </div>
                  <button
                    onClick={handleExportOrdersCsv}
                    className="px-5 py-2.5 text-[10px] font-black uppercase tracking-widest bg-slate-900 text-white hover:bg-indigo-600 rounded-xl flex items-center gap-2 transition-colors"
                  >
                    <Download size={14} /> Export Orders CSV
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const).map(st => {
                    const count = st === 'all' ? orders.length : orders.filter(o => o.status === st).length;
                    return (
                      <button
                        key={st}
                        onClick={() => setOrderStatusFilter(st)}
                        className={`px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
                          orderStatusFilter === st
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        {st} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 uppercase text-[10px] font-black tracking-widest">
                      <th className="px-6 py-4">Order ID</th>
                      <th className="px-6 py-4">Customer & Contact</th>
                      <th className="px-6 py-4">Items</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Dispatch</th>
                      <th className="px-6 py-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-16 text-center text-slate-400 italic">
                          {orders.length === 0 ? 'No orders placed yet.' : `No ${orderStatusFilter} orders found.`}
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map(order => {
                        const rawPhone = (order.customerPhone || order.shippingAddress?.phone || '').trim();
                        const cleanDigits = rawPhone.replace(/[^0-9]/g, '');
                        const waNumber = cleanDigits.startsWith('0')
                          ? `256${cleanDigits.slice(1)}`
                          : cleanDigits.startsWith('256')
                          ? cleanDigits
                          : cleanDigits;
                        const trackingId = `NX-${order.id.toString().slice(-8).toUpperCase()}`;
                        const waMsg = encodeURIComponent(
                          `Hello ${order.customerName || 'Customer'}, update from Nexota Store Uganda on your Cash on Delivery order ${trackingId}: Status is now "${order.status.toUpperCase()}" (Total: ${formatUGX(order.total)}). Questions? Reach us on ${SELLER_CONTACT.phoneRaw}.`
                        );
                        return (
                          <tr key={order.id} className="hover:bg-slate-50 transition-all">
                            <td className="px-6 py-5">
                              <span className="text-sm font-black text-slate-900 font-mono">
                                {trackingId}
                              </span>
                              <div className="text-[10px] text-slate-400 mt-0.5">{new Date(order.timestamp).toLocaleDateString()}</div>
                            </td>
                            <td className="px-6 py-5">
                              <div className="text-sm font-black text-slate-900">{order.customerName}</div>
                              <div className="text-xs text-emerald-600 font-bold">{rawPhone || 'No phone'}</div>
                              {order.shippingAddress && (
                                <div className="text-[11px] text-slate-400">{order.shippingAddress.address}, {order.shippingAddress.city}</div>
                              )}
                            </td>
                            <td className="px-6 py-5 text-xs text-slate-600 font-medium max-w-xs">
                              {order.items.map(i => `${i.name} (x${i.quantity})`).join(', ')}
                            </td>
                            <td className="px-6 py-5">
                              <select
                                value={order.status}
                                onChange={(e) => handleStatusChange(order.id, e.target.value as Order['status'])}
                                className={`text-[10px] font-black uppercase px-3 py-2 rounded-xl border border-slate-200 outline-none cursor-pointer ${
                                  order.status === 'delivered' ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-indigo-600'
                                }`}
                              >
                                <option value="pending">Pending</option>
                                <option value="processing">Processing</option>
                                <option value="shipped">Shipped</option>
                                <option value="delivered">Delivered</option>
                                <option value="cancelled">Cancelled</option>
                              </select>
                            </td>
                            <td className="px-6 py-5">
                              {rawPhone ? (
                                <div className="flex items-center gap-2">
                                  <a
                                    href={`tel:${rawPhone}`}
                                    title="Call Customer"
                                    className="p-2 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 rounded-xl transition-colors"
                                  >
                                    <Phone size={15} />
                                  </a>
                                  <a
                                    href={`https://wa.me/${waNumber}?text=${waMsg}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Send WhatsApp Status Update"
                                    className="p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl transition-colors flex items-center gap-1 text-[10px] font-black uppercase"
                                  >
                                    <MessageCircle size={15} />
                                    <span className="hidden xl:inline">Update</span>
                                  </a>
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-400">No phone</span>
                              )}
                            </td>
                            <td className="px-6 py-5 text-right font-black text-slate-900">
                              {formatUGX(order.total)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* LOGISTICS TAB */}
          {activeTab === 'logistics' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-slide-up">
              <div className="bg-white p-8 rounded-[36px] border border-slate-100 shadow-sm h-fit space-y-4">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                  <Plus size={16} className="text-indigo-600" /> Add Delivery District
                </h4>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">District / City</label>
                  <input
                    type="text"
                    value={newDistrict}
                    onChange={(e) => setNewDistrict(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none text-sm font-bold"
                    placeholder="e.g. Kampala"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Delivery Fee (UGX)</label>
                  <input
                    type="number"
                    step="500"
                    min="0"
                    value={newCost}
                    onChange={(e) => setNewCost(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none text-sm font-bold"
                    placeholder="e.g. 5000"
                  />
                </div>
                <button
                  onClick={handleAddRate}
                  className="w-full bg-slate-900 hover:bg-indigo-600 text-white h-12 rounded-2xl font-black uppercase text-xs tracking-widest transition-all"
                >
                  Save Delivery Rate
                </button>
              </div>

              <div className="lg:col-span-2 bg-white rounded-[36px] border border-slate-100 shadow-sm overflow-hidden">
                <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                  <h4 className="text-xs font-black text-slate-700 uppercase tracking-widest">Configured Delivery Zones</h4>
                  <Truck size={18} className="text-slate-400" />
                </div>
                <div className="divide-y divide-slate-100">
                  {Object.entries(shippingRates).length === 0 ? (
                    <div className="p-16 text-center text-slate-400 italic text-sm">No district rates added yet.</div>
                  ) : (
                    Object.entries(shippingRates).map(([district, cost]) => (
                      <div key={district} className="p-5 flex items-center justify-between hover:bg-slate-50">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                            <MapPin size={18} />
                          </div>
                          <div>
                            <p className="font-black text-slate-900">{district}</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase">Delivery Zone</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-6">
                          <span className="text-base font-black text-indigo-600">{formatUGX(Number(cost))}</span>
                          <button onClick={() => handleDeleteRate(district)} className="p-2 text-slate-300 hover:text-red-500">
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SUPPORT MESSAGES TAB */}
          {activeTab === 'support' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[620px] animate-slide-up">
              <div className="bg-white rounded-[36px] border border-slate-100 shadow-sm overflow-hidden flex flex-col">
                <div className="p-6 bg-slate-50 border-b border-slate-100">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-900">Customer Inquiries</h3>
                </div>
                <div className="flex-grow overflow-y-auto divide-y divide-slate-100">
                  {userChats.length === 0 ? (
                    <div className="p-12 text-center text-slate-400 italic text-sm">No customer messages yet.</div>
                  ) : (
                    userChats.map(chat => (
                      <button
                        key={chat.userId}
                        onClick={() => {
                          setSelectedUserChat(chat.userId);
                          supportMessages
                            .filter(m => m.userId === chat.userId && m.status === 'unread' && !m.isAdmin)
                            .forEach(m => updateMessageStatus(m.id, 'read'));
                        }}
                        className={`w-full p-5 text-left hover:bg-slate-50 transition-all flex items-center gap-3 ${selectedUserChat === chat.userId ? 'bg-indigo-50 border-r-4 border-indigo-600' : ''}`}
                      >
                        <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500 font-black relative shrink-0">
                          {(chat.lastMsg.userName || 'U').charAt(0)}
                          {chat.unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-600 text-white text-[9px] flex items-center justify-center rounded-full">
                              {chat.unreadCount}
                            </span>
                          )}
                        </div>
                        <div className="flex-grow min-w-0">
                          <h4 className="text-sm font-black text-slate-900 truncate">{chat.lastMsg.userName}</h4>
                          <p className="text-xs text-slate-500 truncate">{chat.lastMsg.message}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div className="lg:col-span-2 bg-slate-900 rounded-[36px] shadow-xl flex flex-col overflow-hidden">
                {selectedUserChat ? (
                  <>
                    <div className="p-6 bg-slate-800/50 border-b border-white/5 flex items-center gap-3">
                      <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
                        <MessageSquare size={20} className="text-white" />
                      </div>
                      <div>
                        <h3 className="text-base font-black text-white">{supportMessages.find(m => m.userId === selectedUserChat)?.userName}</h3>
                        <p className="text-[10px] text-slate-400 font-bold">{supportMessages.find(m => m.userId === selectedUserChat)?.userEmail}</p>
                      </div>
                    </div>

                    <div ref={scrollRef} className="flex-grow overflow-y-auto p-6 space-y-4">
                      {supportMessages.filter(m => m.userId === selectedUserChat).map(msg => (
                        <div key={msg.id} className={`flex ${msg.isAdmin ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[75%] p-4 rounded-2xl text-sm ${
                            msg.isAdmin ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-200'
                          }`}>
                            <p>{msg.message}</p>
                            <span className="text-[9px] opacity-50 block mt-1">
                              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleSendReply} className="p-5 bg-slate-800/50 border-t border-white/5 flex gap-3">
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Type reply..."
                        className="flex-grow bg-slate-900 border border-white/10 rounded-2xl px-5 py-3 text-white text-sm font-bold outline-none"
                      />
                      <button type="submit" disabled={!replyText.trim()} className="w-14 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center disabled:opacity-50">
                        <Send size={18} />
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 p-10 text-center">
                    <MessageSquare size={40} className="mb-3 opacity-30" />
                    <p className="text-sm font-bold">Select a conversation on the left to reply.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      <AdminProductModal
        isOpen={isProductModalOpen}
        editingProduct={editingProduct}
        onClose={() => {
          setIsProductModalOpen(false);
          setEditingProduct(null);
        }}
        onSubmit={handleProductSubmit}
      />

      <AdminPromotionModal
        isOpen={isPromoModalOpen}
        editingPromo={editingPromo}
        products={products}
        onClose={() => {
          setIsPromoModalOpen(false);
          setEditingPromo(null);
        }}
        onSubmit={handlePromoSubmit}
      />
    </div>
  );
};

export default AdminPanel;
