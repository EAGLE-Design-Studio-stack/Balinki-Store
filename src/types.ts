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

export interface VendorStore {
  id: string;
  name: string;
  ownerName: string;
  ownerEmail: string;
  phone: string;
  accessPin: string;
  address: string;
  city: string;
  pinCode: string;
  lat: number;
  lng: number;
  expressRadiusKm: number;
  expressDeliveryMinutes: number;
  isOpen: boolean;
  active: boolean;
  shopCategory?: string;
  description?: string;
  prepTimeMinutes?: number;
  readyForInstantDelivery?: boolean;
  approvalStatus?: 'Approved' | 'Pending' | 'Paused';
  accentColor?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface VendorInventoryItem {
  id: string; // `${vendorId}__${productId}`
  vendorId: string;
  productId: string;
  price: number;
  mrp: number;
  stock: number;
  available: boolean;
  isCustom?: boolean;
  // Optional overrides or custom product metadata
  name?: string;
  description?: string;
  imageUrl?: string;
  artworkKey?: string;
  packSize?: string;
  categories?: string[];
  featured?: boolean;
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
  brand?: string;
  imageUrl?: string;
  artworkKey?: string;
  packSize: string;
  mrp: number;
  price: number;
  stock: number;
  categories: string[];
  featured: boolean;
  vendorId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  productId: string;
  vendorId?: string;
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
  address?: string;
  landmark?: string;
  city?: string;
  pinCode?: string;
  authMode: 'firebase' | 'otp-local';
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomerRecord {
  uid: string;
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  landmark?: string;
  city?: string;
  pinCode?: string;
  signupMethod: 'google' | 'phone';
  createdAt: string;
  updatedAt: string;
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

export type RiderStage =
  | 'heading_to_shop'
  | 'at_shop'
  | 'out_for_delivery'
  | 'delivered';

export interface Rider {
  id: string;
  riderCode?: string;
  name: string;
  phone: string;
  address?: string;
  aadhaarNumber?: string;
  bikeNumber?: string;
  vehicle: string;
  zone?: string;
  loginPin?: string;
  status: RiderStatus;
  active: boolean;
  lat?: number;
  lng?: number;
  lastLocationUpdatedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface RiderApplication {
  id: string;
  riderId?: string;
  riderCode?: string;
  fullName: string;
  phone: string;
  address: string;
  aadhaarNumber: string;
  bikeNumber: string;
  vehicleType: string;
  zone: string;
  pin: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  vendorId?: string;
  vendorName?: string;
  pickupAddress?: string;
  pickupLat?: number;
  pickupLng?: number;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  pinCode: string;
  dropLat?: number;
  dropLng?: number;
  distanceKm: number;
  deliveryMode: DeliveryMode;
  etaMinutes: number;
  items: OrderItemSnapshot[];
  itemTotal: number;
  deliveryFee: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  deliveryOtp?: string;
  otpVerified?: boolean;
  deliveredAt?: string;
  riderId?: string;
  riderName?: string;
  riderPhone?: string;
  riderVehicle?: string;
  riderLat?: number;
  riderLng?: number;
  riderStage?: RiderStage;
  locationUpdatedAt?: string;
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

export type AppView = 'store' | 'tracking' | 'profile' | 'admin' | 'vendor' | 'rider';
