export type DeliveryMode = 'express' | 'standard';

export type OrderStatus =
  | 'Order Placed'
  | 'Packed'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'COD' | 'UPI';

export interface StoreSettings {
  storeName: string;
  address: string;
  lat: number;
  lng: number;
  expressRadiusKm: number;
  expressDeliveryMinutes: number;
  expressFee: number;
  standardFee: number;
  freeDeliveryAbove: number;
  standardEtaText: string;
  phone: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  iconName: string;
  sortOrder: number;
  active: boolean;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaCategory: string;
  imageUrl: string;
  sortOrder: number;
  active: boolean;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  imageUrl?: string;
  artworkKey?: string;
  packSize: string;
  mrp: number;
  price: number;
  stock: number;
  categories: string[];
  featured: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  productId: string;
  name: string;
  packSize: string;
  price: number;
  mrp: number;
  quantity: number;
  imageUrl?: string;
  artworkKey?: string;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  phone: string;
  phoneVerified: boolean;
  email?: string;
  authMode: 'firebase' | 'otp-local';
  createdAt?: string;
  updatedAt?: string;
}

export interface UserAddress {
  id: string;
  userId: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  landmark?: string;
  city: string;
  pinCode: string;
  lat?: number;
  lng?: number;
  isDefault: boolean;
  createdAt?: string;
}

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  packSize: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  artworkKey?: string;
}

export type RiderStatus = 'Available' | 'On Delivery' | 'Offline';

export interface Rider {
  id: string;
  name: string;
  phone: string;
  vehicle: string;
  zone?: string;
  status: RiderStatus;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  pinCode: string;
  distanceKm: number;
  deliveryMode: DeliveryMode;
  etaMinutes: number;
  items: OrderItemSnapshot[];
  itemTotal: number;
  deliveryFee: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  riderId?: string;
  riderName?: string;
  riderPhone?: string;
  riderVehicle?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SelectedLocation {
  label: string;
  addressText: string;
  pinCode: string;
  lat: number;
  lng: number;
  source: 'preset' | 'gps' | 'address';
}

export type AppView = 'store' | 'tracking' | 'profile' | 'admin';
