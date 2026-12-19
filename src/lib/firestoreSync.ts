import React from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  Banner,
  Category,
  Order,
  OrderStatus,
  Product,
  Rider,
  RiderStatus,
  StoreSettings,
  UserAddress,
  UserProfile,
  VendorInventoryItem,
  VendorStore,
} from '../types';

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export async function fetchStoreSettingsFromCloud(): Promise<StoreSettings | null> {
  const path = 'storeSettings/main';
  try {
    const snap = await getDoc(doc(db, 'storeSettings', 'main'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      storeName: String(d.storeName ?? 'Balinki Gift And Toys'),
      address: String(d.address ?? ''),
      lat: Number(d.lat ?? 24.1656),
      lng: Number(d.lng ?? 85.8555),
      expressRadiusKm: Number(d.expressRadiusKm ?? 5),
      expressDeliveryMinutes: Number(d.expressDeliveryMinutes ?? 10),
      expressFee: Number(d.expressFee ?? 19),
      standardFee: Number(d.standardFee ?? 39),
      freeDeliveryAbove: Number(d.freeDeliveryAbove ?? 499),
      standardEtaText: String(d.standardEtaText ?? 'Standard Delivery · 1–2 Days'),
      phone: String(d.phone ?? '9876543210'),
      updatedAt: tsToIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStoreSettingsToCloud(settings: StoreSettings): Promise<void> {
  const path = 'storeSettings/main';
  try {
    await setDoc(doc(db, 'storeSettings', 'main'), {
      storeName: settings.storeName.trim().slice(0, 80),
      address: settings.address.trim().slice(0, 200),
      lat: Number(settings.lat),
      lng: Number(settings.lng),
      expressRadiusKm: Math.min(50, Math.max(0.5, Number(settings.expressRadiusKm))),
      expressDeliveryMinutes: Math.min(120, Math.max(5, Math.round(Number(settings.expressDeliveryMinutes)))),
      expressFee: Math.min(500, Math.max(0, Number(settings.expressFee))),
      standardFee: Math.min(1000, Math.max(0, Number(settings.standardFee))),
      freeDeliveryAbove: Math.min(50000, Math.max(0, Number(settings.freeDeliveryAbove))),
      standardEtaText: settings.standardEtaText.trim().slice(0, 80),
      phone: settings.phone.trim().slice(0, 15),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCategoriesFromCloud(isAdmin: boolean): Promise<Category[] | null> {
  const path = 'categories';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const list = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: String(d.id ?? docSnap.id),
        name: String(d.name ?? ''),
        slug: String(d.slug ?? ''),
        description: d.description ? String(d.description) : '',
        iconName: String(d.iconName ?? 'Gift'),
        sortOrder: Number(d.sortOrder ?? 0),
        active: Boolean(d.active),
      };
    });
    return list.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCategoryInCloud(category: Category): Promise<void> {
  const path = `categories/${category.id}`;
  try {
    await setDoc(doc(db, 'categories', category.id), {
      id: category.id,
      name: category.name.trim().slice(0, 48),
      slug: category.slug.trim().toLowerCase().slice(0, 48),
      description: (category.description ?? '').trim().slice(0, 160),
      iconName: category.iconName.trim().slice(0, 32),
      sortOrder: Number(category.sortOrder) || 0,
      active: Boolean(category.active),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCategoryInCloud(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchBannersFromCloud(isAdmin: boolean): Promise<Banner[] | null> {
  const path = 'banners';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(25))
      : query(collection(db, path), where('active', '==', true), limit(25));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const list = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: String(d.id ?? docSnap.id),
        title: String(d.title ?? ''),
        subtitle: String(d.subtitle ?? ''),
        ctaText: String(d.ctaText ?? 'Shop Now'),
        ctaCategory: String(d.ctaCategory ?? 'all'),
        imageUrl: String(d.imageUrl ?? ''),
        sortOrder: Number(d.sortOrder ?? 0),
        active: Boolean(d.active),
      };
    });
    return list.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertBannerInCloud(banner: Banner): Promise<void> {
  const path = `banners/${banner.id}`;
  try {
    await setDoc(doc(db, 'banners', banner.id), {
      id: banner.id,
      title: banner.title.trim().slice(0, 80),
      subtitle: banner.subtitle.trim().slice(0, 180),
      ctaText: banner.ctaText.trim().slice(0, 32),
      ctaCategory: banner.ctaCategory.trim().slice(0, 48),
      imageUrl: banner.imageUrl.trim().slice(0, 600),
      sortOrder: Number(banner.sortOrder) || 0,
      active: Boolean(banner.active),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBannerInCloud(bannerId: string): Promise<void> {
  const path = `banners/${bannerId}`;
  try {
    await deleteDoc(doc(db, 'banners', bannerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchProductsFromCloud(): Promise<Product[] | null> {
  const path = 'products';
  try {
    const q = query(collection(db, path), where('stock', '>=', 0), limit(150));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: String(d.id ?? docSnap.id),
        name: String(d.name ?? ''),
        description: String(d.description ?? ''),
        brand: d.brand ? String(d.brand) : undefined,
        imageUrl: d.imageUrl ? String(d.imageUrl) : undefined,
        artworkKey: d.artworkKey ? String(d.artworkKey) : undefined,
        packSize: String(d.packSize ?? '1 pc'),
        mrp: Number(d.mrp ?? 0),
        price: Number(d.price ?? 0),
        stock: Number(d.stock ?? 0),
        categories: Array.isArray(d.categories) ? d.categories.map(String).slice(0, 10) : ['others'],
        featured: Boolean(d.featured),
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertProductInCloud(product: Product, isNew: boolean): Promise<void> {
  const path = `products/${product.id}`;
  const ref = doc(db, 'products', product.id);
  const categories = product.categories.length > 0 ? product.categories.slice(0, 10) : ['others'];
  const basePayload: Record<string, unknown> = {
    id: product.id,
    name: product.name.trim().slice(0, 100),
    description: product.description.trim().slice(0, 500),
    packSize: product.packSize.trim().slice(0, 48),
    mrp: Math.max(0, Number(product.mrp)),
    price: Math.max(0, Number(product.price)),
    stock: Math.max(0, Math.round(Number(product.stock))),
    categories,
    featured: Boolean(product.featured),
    updatedAt: serverTimestamp(),
  };
  if (product.brand) basePayload.brand = product.brand.trim().slice(0, 60);
  if (product.imageUrl) basePayload.imageUrl = product.imageUrl.trim().slice(0, 600);
  if (product.artworkKey) basePayload.artworkKey = product.artworkKey.trim().slice(0, 40);

  try {
    if (isNew) {
      await setDoc(ref, { ...basePayload, createdAt: serverTimestamp() });
    } else {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        await updateDoc(ref, basePayload);
      } else {
        await setDoc(ref, { ...basePayload, createdAt: serverTimestamp() });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProductInCloud(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedCatalogToCloud(
  settings: StoreSettings,
  categories: Category[],
  banners: Banner[],
  products: Product[]
): Promise<void> {
  try {
    await saveStoreSettingsToCloud(settings);
    const batch = writeBatch(db);
    categories.slice(0, 20).forEach((cat) => {
      batch.set(doc(db, 'categories', cat.id), {
        id: cat.id,
        name: cat.name.slice(0, 48),
        slug: cat.slug.slice(0, 48),
        description: (cat.description ?? '').slice(0, 160),
        iconName: cat.iconName.slice(0, 32),
        sortOrder: cat.sortOrder,
        active: cat.active,
      });
    });
    banners.slice(0, 10).forEach((banner) => {
      batch.set(doc(db, 'banners', banner.id), {
        id: banner.id,
        title: banner.title.slice(0, 80),
        subtitle: banner.subtitle.slice(0, 180),
        ctaText: banner.ctaText.slice(0, 32),
        ctaCategory: banner.ctaCategory.slice(0, 48),
        imageUrl: banner.imageUrl.slice(0, 600),
        sortOrder: banner.sortOrder,
        active: banner.active,
      });
    });
    products.slice(0, 50).forEach((prod) => {
      const payload: Record<string, unknown> = {
        id: prod.id,
        name: prod.name.slice(0, 100),
        description: prod.description.slice(0, 500),
        packSize: prod.packSize.slice(0, 48),
        mrp: prod.mrp,
        price: prod.price,
        stock: prod.stock,
        categories: prod.categories.slice(0, 10),
        featured: prod.featured,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (prod.imageUrl) payload.imageUrl = prod.imageUrl.slice(0, 600);
      if (prod.artworkKey) payload.artworkKey = prod.artworkKey.slice(0, 40);
      batch.set(doc(db, 'products', prod.id), payload);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'catalog-seed');
  }
}

export async function fetchUserProfileFromCloud(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid ?? uid),
      fullName: String(d.fullName ?? ''),
      phone: String(d.phone ?? ''),
      phoneVerified: Boolean(d.phoneVerified),
      email: d.email ? String(d.email) : undefined,
      authMode: 'firebase',
      createdAt: tsToIso(d.createdAt),
      updatedAt: tsToIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertUserProfileInCloud(profile: UserProfile): Promise<void> {
  const path = `users/${profile.uid}`;
  const ref = doc(db, 'users', profile.uid);
  try {
    const snap = await getDoc(ref);
    const base: Record<string, unknown> = {
      fullName: profile.fullName.trim().slice(0, 80),
      phone: profile.phone.trim().slice(0, 15),
      phoneVerified: Boolean(profile.phoneVerified),
      updatedAt: serverTimestamp(),
    };
    if (profile.email) base.email = profile.email.trim().slice(0, 120);
    if (snap.exists()) {
      await updateDoc(ref, base);
    } else {
      await setDoc(ref, {
        ...base,
        uid: profile.uid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllUsersFromCloud(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        uid: String(d.uid ?? docSnap.id),
        fullName: String(d.fullName ?? 'Customer'),
        phone: String(d.phone ?? ''),
        phoneVerified: Boolean(d.phoneVerified),
        email: d.email ? String(d.email) : undefined,
        authMode: 'firebase',
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAddressesFromCloud(uid: string): Promise<UserAddress[]> {
  const path = `users/${uid}/addresses`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(25)));
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: String(d.id ?? docSnap.id),
        userId: String(d.userId ?? uid),
        label: String(d.label ?? 'Home'),
        fullName: String(d.fullName ?? ''),
        phone: String(d.phone ?? ''),
        line1: String(d.line1 ?? ''),
        landmark: d.landmark ? String(d.landmark) : '',
        city: String(d.city ?? 'Sariya, Giridih'),
        pinCode: String(d.pinCode ?? '825320'),
        lat: typeof d.lat === 'number' ? d.lat : undefined,
        lng: typeof d.lng === 'number' ? d.lng : undefined,
        isDefault: Boolean(d.isDefault),
        createdAt: tsToIso(d.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAddressToCloud(uid: string, address: UserAddress): Promise<void> {
  const path = `users/${uid}/addresses/${address.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: address.id,
      userId: uid,
      label: address.label.trim().slice(0, 32),
      fullName: address.fullName.trim().slice(0, 80),
      phone: address.phone.trim().slice(0, 15),
      line1: address.line1.trim().slice(0, 200),
      landmark: (address.landmark ?? '').trim().slice(0, 100),
      city: address.city.trim().slice(0, 64),
      pinCode: address.pinCode.trim().slice(0, 6),
      isDefault: Boolean(address.isDefault),
      createdAt: serverTimestamp(),
    };
    if (typeof address.lat === 'number') payload.lat = address.lat;
    if (typeof address.lng === 'number') payload.lng = address.lng;
    await setDoc(doc(db, `users/${uid}/addresses`, address.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAddressFromCloud(uid: string, addressId: string): Promise<void> {
  const path = `users/${uid}/addresses/${addressId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/addresses`, addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchOrdersFromCloud(uid: string, isAdmin: boolean): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(100))
      : query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const list = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: String(d.id ?? docSnap.id),
        orderNumber: String(d.orderNumber ?? docSnap.id),
        userId: String(d.userId ?? ''),
        customerName: String(d.customerName ?? ''),
        customerPhone: String(d.customerPhone ?? ''),
        deliveryAddress: String(d.deliveryAddress ?? ''),
        pinCode: String(d.pinCode ?? '825320'),
        distanceKm: Number(d.distanceKm ?? 0),
        deliveryMode: d.deliveryMode === 'standard' ? 'standard' : 'express',
        etaMinutes: Number(d.etaMinutes ?? 10),
        items: Array.isArray(d.items) ? d.items : [],
        itemTotal: Number(d.itemTotal ?? 0),
        deliveryFee: Number(d.deliveryFee ?? 0),
        grandTotal: Number(d.grandTotal ?? 0),
        paymentMethod: d.paymentMethod === 'UPI' ? 'UPI' : 'COD',
        status: (d.status as OrderStatus) || 'Order Placed',
        deliveryOtp: d.deliveryOtp ? String(d.deliveryOtp) : undefined,
        otpVerified: Boolean(d.otpVerified),
        deliveredAt: d.deliveredAt ? String(d.deliveredAt) : undefined,
        riderId: d.riderId ? String(d.riderId) : undefined,
        riderName: d.riderName ? String(d.riderName) : undefined,
        riderPhone: d.riderPhone ? String(d.riderPhone) : undefined,
        riderVehicle: d.riderVehicle ? String(d.riderVehicle) : undefined,
        vendorId: d.vendorId ? String(d.vendorId) : undefined,
        vendorName: d.vendorName ? String(d.vendorName) : undefined,
        pickupAddress: d.pickupAddress ? String(d.pickupAddress) : undefined,
        pickupLat: typeof d.pickupLat === 'number' ? d.pickupLat : undefined,
        pickupLng: typeof d.pickupLng === 'number' ? d.pickupLng : undefined,
        dropLat: typeof d.dropLat === 'number' ? d.dropLat : undefined,
        dropLng: typeof d.dropLng === 'number' ? d.dropLng : undefined,
        riderLat: typeof d.riderLat === 'number' ? d.riderLat : undefined,
        riderLng: typeof d.riderLng === 'number' ? d.riderLng : undefined,
        riderStage: d.riderStage ? String(d.riderStage) : undefined,
        locationUpdatedAt: d.locationUpdatedAt ? String(d.locationUpdatedAt) : undefined,
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      } as Order;
    });
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createOrderInCloud(order: Order): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: order.id,
      orderNumber: order.orderNumber.slice(0, 24),
      userId: order.userId,
      customerName: order.customerName.trim().slice(0, 80),
      customerPhone: order.customerPhone.trim().slice(0, 15),
      deliveryAddress: order.deliveryAddress.trim().slice(0, 250),
      pinCode: order.pinCode.trim().slice(0, 6),
      distanceKm: Number(order.distanceKm),
      deliveryMode: order.deliveryMode,
      etaMinutes: Number(order.etaMinutes),
      items: order.items.slice(0, 30),
      itemTotal: Number(order.itemTotal),
      deliveryFee: Number(order.deliveryFee),
      grandTotal: Number(order.grandTotal),
      paymentMethod: order.paymentMethod,
      status: 'Order Placed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (order.deliveryOtp) payload.deliveryOtp = order.deliveryOtp.slice(0, 6);
    if (order.otpVerified !== undefined) payload.otpVerified = Boolean(order.otpVerified);
    if (order.deliveredAt) payload.deliveredAt = order.deliveredAt.slice(0, 40);
    if (order.riderId) payload.riderId = order.riderId.slice(0, 64);
    if (order.riderName) payload.riderName = order.riderName.slice(0, 64);
    if (order.riderPhone) payload.riderPhone = order.riderPhone.slice(0, 15);
    if (order.riderVehicle) payload.riderVehicle = order.riderVehicle.slice(0, 48);
    if (order.vendorId) payload.vendorId = order.vendorId.slice(0, 64);
    if (order.vendorName) payload.vendorName = order.vendorName.slice(0, 100);
    if (order.pickupAddress) payload.pickupAddress = order.pickupAddress.slice(0, 220);
    if (typeof order.pickupLat === 'number') payload.pickupLat = order.pickupLat;
    if (typeof order.pickupLng === 'number') payload.pickupLng = order.pickupLng;
    if (typeof order.dropLat === 'number') payload.dropLat = order.dropLat;
    if (typeof order.dropLng === 'number') payload.dropLng = order.dropLng;
    if (typeof order.riderLat === 'number') payload.riderLat = order.riderLat;
    if (typeof order.riderLng === 'number') payload.riderLng = order.riderLng;
    if (order.riderStage) payload.riderStage = order.riderStage.slice(0, 32);
    if (order.locationUpdatedAt) payload.locationUpdatedAt = order.locationUpdatedAt.slice(0, 40);
    await setDoc(doc(db, 'orders', order.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrderStatusInCloud(
  orderId: string,
  status: OrderStatus,
  rider?: {
    id?: string;
    name?: string;
    phone?: string;
    vehicle?: string;
    lat?: number;
    lng?: number;
    stage?: string;
    locationUpdatedAt?: string;
    otpVerified?: boolean;
    deliveredAt?: string;
  } | null
): Promise<boolean> {
  const path = `orders/${orderId}`;
  const ref = doc(db, 'orders', orderId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return false;
    }
    const payload: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (rider === null) {
      payload.riderId = '';
      payload.riderName = '';
      payload.riderPhone = '';
      payload.riderVehicle = '';
      payload.riderStage = '';
    } else if (rider) {
      if (rider.id !== undefined) payload.riderId = rider.id.slice(0, 64);
      if (rider.name !== undefined) payload.riderName = rider.name.slice(0, 64);
      if (rider.phone !== undefined) payload.riderPhone = rider.phone.slice(0, 15);
      if (rider.vehicle !== undefined) payload.riderVehicle = rider.vehicle.slice(0, 48);
      if (typeof rider.lat === 'number') payload.riderLat = rider.lat;
      if (typeof rider.lng === 'number') payload.riderLng = rider.lng;
      if (rider.stage !== undefined) payload.riderStage = rider.stage.slice(0, 32);
      if (rider.locationUpdatedAt !== undefined) {
        payload.locationUpdatedAt = rider.locationUpdatedAt.slice(0, 40);
      }
      if (rider.otpVerified !== undefined) payload.otpVerified = Boolean(rider.otpVerified);
      if (rider.deliveredAt !== undefined) payload.deliveredAt = rider.deliveredAt.slice(0, 40);
    }
    await updateDoc(ref, payload);
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchRidersFromCloud(): Promise<Rider[] | null> {
  const path = 'riders';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    if (snap.empty) return null;
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: String(d.id ?? docSnap.id),
        riderCode: d.riderCode ? String(d.riderCode) : undefined,
        name: String(d.name ?? ''),
        phone: String(d.phone ?? ''),
        address: d.address ? String(d.address) : undefined,
        aadhaarNumber: d.aadhaarNumber ? String(d.aadhaarNumber) : undefined,
        bikeNumber: d.bikeNumber ? String(d.bikeNumber) : undefined,
        vehicle: String(d.vehicle ?? ''),
        zone: d.zone ? String(d.zone) : '',
        status: (d.status as RiderStatus) || 'Available',
        active: Boolean(d.active),
        lat: typeof d.lat === 'number' ? d.lat : undefined,
        lng: typeof d.lng === 'number' ? d.lng : undefined,
        lastLocationUpdatedAt: d.lastLocationUpdatedAt ? String(d.lastLocationUpdatedAt) : undefined,
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertRiderInCloud(rider: Rider, isNew: boolean): Promise<void> {
  const path = `riders/${rider.id}`;
  const ref = doc(db, 'riders', rider.id);
  const basePayload: Record<string, unknown> = {
    id: rider.id,
    name: rider.name.trim().slice(0, 64),
    phone: rider.phone.trim().slice(0, 15),
    vehicle: rider.vehicle.trim().slice(0, 48),
    zone: (rider.zone ?? '').trim().slice(0, 80),
    status: rider.status,
    active: Boolean(rider.active),
    updatedAt: serverTimestamp(),
  };
  if (rider.riderCode) basePayload.riderCode = rider.riderCode.trim().slice(0, 24);
  if (rider.address) basePayload.address = rider.address.trim().slice(0, 200);
  if (rider.aadhaarNumber) basePayload.aadhaarNumber = rider.aadhaarNumber.trim().slice(0, 20);
  if (rider.bikeNumber) basePayload.bikeNumber = rider.bikeNumber.trim().slice(0, 32);
  if (typeof rider.lat === 'number') basePayload.lat = rider.lat;
  if (typeof rider.lng === 'number') basePayload.lng = rider.lng;
  if (rider.lastLocationUpdatedAt) {
    basePayload.lastLocationUpdatedAt = rider.lastLocationUpdatedAt.slice(0, 40);
  }
  try {
    if (isNew) {
      await setDoc(ref, { ...basePayload, createdAt: serverTimestamp() });
    } else {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        await updateDoc(ref, basePayload);
      } else {
        await setDoc(ref, { ...basePayload, createdAt: serverTimestamp() });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRiderInCloud(riderId: string): Promise<void> {
  const path = `riders/${riderId}`;
  try {
    await deleteDoc(doc(db, 'riders', riderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertVendorInCloud(vendor: VendorStore): Promise<void> {
  const path = `vendors/${vendor.id}`;
  try {
    await setDoc(doc(db, 'vendors', vendor.id), {
      id: vendor.id,
      name: vendor.name.trim().slice(0, 100),
      ownerName: vendor.ownerName.trim().slice(0, 64),
      ownerEmail: (vendor.ownerEmail ?? '').trim().slice(0, 120),
      phone: vendor.phone.trim().slice(0, 15),
      address: vendor.address.trim().slice(0, 200),
      city: vendor.city.trim().slice(0, 80),
      pinCode: vendor.pinCode.trim().slice(0, 6),
      lat: Number(vendor.lat),
      lng: Number(vendor.lng),
      expressRadiusKm: Math.min(50, Math.max(0.5, Number(vendor.expressRadiusKm))),
      expressDeliveryMinutes: Math.min(120, Math.max(5, Math.round(Number(vendor.expressDeliveryMinutes)))),
      isOpen: Boolean(vendor.isOpen),
      active: Boolean(vendor.active),
      shopCategory: (vendor.shopCategory ?? 'Gifts & Stationery').slice(0, 64),
      description: (vendor.description ?? '').slice(0, 220),
      prepTimeMinutes: Number(vendor.prepTimeMinutes ?? 5),
      readyForInstantDelivery: vendor.readyForInstantDelivery !== false,
      approvalStatus: (vendor.approvalStatus ?? 'Approved').slice(0, 24),
      accentColor: (vendor.accentColor ?? '#F97316').slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteVendorInCloud(vendorId: string): Promise<void> {
  const path = `vendors/${vendorId}`;
  try {
    await deleteDoc(doc(db, 'vendors', vendorId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertVendorInventoryInCloud(item: VendorInventoryItem): Promise<void> {
  const path = `vendorInventory/${item.id}`;
  try {
    await setDoc(doc(db, 'vendorInventory', item.id), {
      id: item.id,
      vendorId: item.vendorId,
      productId: item.productId,
      price: Math.max(0, Number(item.price)),
      mrp: Math.max(0, Number(item.mrp)),
      stock: Math.max(0, Math.round(Number(item.stock))),
      available: Boolean(item.available),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
