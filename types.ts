export interface Product {
  id: string;
  sku?: string;
  name: string;
  price: number;
  costPrice: number;
  category: string;
  image: string;
  images?: string[];
  rating: number;
  description: string;
  isNew?: boolean;
  colors?: string[];
  stock: number;
  sector?: 'tech' | 'art';
  specs?: Record<string, string>;
  addedByAdmin?: boolean;
  isHot?: boolean;
  originalPrice?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface ShippingAddress {
  fullName: string;
  address: string;
  city: string;
  country: string;
  postalCode: string;
  phone: string;
  lat?: number;
  lng?: number;
}

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  items: CartItem[];
  total: number;
  profit: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  timestamp: string;
  paymentMethod?: 'cod' | 'direct_contact';
  paymentStatus?: 'paid' | 'unpaid' | 'pending';
  shippingAddress?: ShippingAddress;
  trackingNumber?: string;
  estimatedDelivery?: string;
  shippingCost?: number;
}

export interface ShippingRate {
  district: string;
  cost: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  isLoggedIn: boolean;
  role: 'admin' | 'customer';
  phone?: string;
  department?: string;
}

export interface AnalyticsData {
  totalRevenue: number;
  totalProfit: number;
  activeOrders: number;
  totalProducts: number;
  totalStockUnits: number;
  lowStockCount: number;
}

export interface CloudBackupSnapshot {
  id: string;
  createdAt: string;
  createdBy: string;
  note: string;
  productCount: number;
  totalStockUnits: number;
  products: Record<string, Product>;
  shippingRates?: Record<string, number>;
}

export interface InventoryLog {
  id: string;
  action: 'create' | 'update' | 'delete' | 'stock_adjust' | 'backup' | 'restore';
  productId?: string;
  productName?: string;
  details: string;
  adminEmail: string;
  timestamp: string;
}

export interface SupportMessage {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  message: string;
  timestamp: number;
  status: 'unread' | 'read' | 'replied';
  isAdmin: boolean;
  replyTo?: string;
}

export interface PromotionCard {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  discountLabel?: string;
  image?: string;
  productId?: string;
  category?: string;
  themeColor: 'orange' | 'indigo' | 'emerald' | 'slate';
  active: boolean;
  isPromotionRecord?: boolean;
  createdAt: string;
  updatedAt?: string;
}
