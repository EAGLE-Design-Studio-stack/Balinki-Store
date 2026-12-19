import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { ArrowRight, Bike, Lock, MapPin, ShoppingBag, Store, Truck } from 'lucide-react';
import {
  BRAND_LOGO_URL,
  buildInitialVendorInventory,
  buildVendorInventoryForStore,
  DEFAULT_BANNERS,
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_RIDERS,
  DEFAULT_STORE_SETTINGS,
  DEFAULT_VENDORS,
} from './data/seedData';
import {
  auth,
  googleProvider,
  isVerifiedAdminEmail,
  testConnection,
} from './lib/firebase';
import {
  createOrderInCloud,
  deleteAddressFromCloud,
  deleteBannerInCloud,
  deleteCategoryInCloud,
  deleteProductInCloud,
  deleteRiderInCloud,
  deleteVendorInCloud,
  fetchAddressesFromCloud,
  fetchAllUsersFromCloud,
  fetchBannersFromCloud,
  fetchCategoriesFromCloud,
  fetchOrdersFromCloud,
  fetchProductsFromCloud,
  fetchRidersFromCloud,
  fetchStoreSettingsFromCloud,
  fetchUserProfileFromCloud,
  saveAddressToCloud,
  saveStoreSettingsToCloud,
  seedCatalogToCloud,
  updateOrderStatusInCloud,
  upsertBannerInCloud,
  upsertCategoryInCloud,
  upsertProductInCloud,
  upsertRiderInCloud,
  upsertUserProfileInCloud,
  upsertVendorInCloud,
  upsertVendorInventoryInCloud,
} from './lib/firestoreSync';
import {
  calculateDeliveryQuote,
  formatINR,
  getDiscountPercent,
  haversineDistanceKm,
  PRESET_LOCATIONS,
} from './lib/geo';
import { CURRENT_CATALOG_VERSION, sanitizeId, storage } from './lib/storage';
import type {
  AppView,
  Banner,
  CartItem,
  Category,
  CustomerRecord,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  Rider,
  RiderApplication,
  RiderStage,
  SelectedLocation,
  StoreSettings,
  UserAddress,
  UserProfile,
  VendorInventoryItem,
  VendorStore,
} from './types';
import { Header } from './components/Header';
import { HeroCarousel } from './components/HeroCarousel';
import { CategoryBar } from './components/CategoryBar';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { LocationModal } from './components/LocationModal';
import { CartDrawer } from './components/CartDrawer';
import { AuthModal, type PhoneSignupDetails } from './components/AuthModal';
import { OrderTrackingView } from './components/OrderTrackingView';
import { ProfileView } from './components/ProfileView';
import { AdminDashboard } from './components/AdminDashboard';
import { VendorDashboard } from './components/VendorDashboard';
import { RiderDashboard } from './components/RiderDashboard';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount';

function getInitialView(): AppView {
  const hash = window.location.hash.toLowerCase();
  if (hash === '#/admin' || hash === '#admin') return 'admin';
  if (hash === '#/vendor' || hash === '#vendor') return 'vendor';
  if (hash === '#/rider' || hash === '#rider') return 'rider';
  if (hash === '#/tracking') return 'tracking';
  if (hash === '#/profile') return 'profile';
  return 'store';
}

export default function App() {
  const [settings, setSettings] = useState<StoreSettings>(() =>
    storage.loadSettings(DEFAULT_STORE_SETTINGS)
  );
  const [categories, setCategories] = useState<Category[]>(() =>
    storage.loadCategories(DEFAULT_CATEGORIES)
  );
  const [banners, setBanners] = useState<Banner[]>(() => {
    if (storage.loadCatalogVersion() < CURRENT_CATALOG_VERSION) return DEFAULT_BANNERS;
    const loaded = storage.loadBanners(DEFAULT_BANNERS);
    return loaded.length >= 5 ? loaded : DEFAULT_BANNERS;
  });
  const [products, setProducts] = useState<Product[]>(() => {
    if (storage.loadCatalogVersion() < CURRENT_CATALOG_VERSION) return DEFAULT_PRODUCTS;
    const loaded = storage.loadProducts(DEFAULT_PRODUCTS);
    return loaded.length >= 50 ? loaded : DEFAULT_PRODUCTS;
  });
  const [riders, setRiders] = useState<Rider[]>(() => {
    const loaded = storage.loadRiders(DEFAULT_RIDERS);
    return loaded.map((r, i) => ({
      ...r,
      riderCode: r.riderCode ?? `RDR-${101 + i}`,
      loginPin: r.loginPin ?? String((i + 1) * 1111).slice(0, 4),
    }));
  });
  const [riderApplications, setRiderApplications] = useState<RiderApplication[]>(() =>
    storage.loadRiderApplications()
  );
  const [customers, setCustomers] = useState<CustomerRecord[]>(() => storage.loadCustomers());
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() =>
    storage.loadAdminSession()
  );
  const [vendors, setVendors] = useState<VendorStore[]>(() => {
    const loaded = storage.loadVendors(DEFAULT_VENDORS);
    return loaded.length > 0 ? loaded : DEFAULT_VENDORS;
  });
  const [vendorInventory, setVendorInventory] = useState<VendorInventoryItem[]>(() => {
    const initialVendors = storage.loadVendors(DEFAULT_VENDORS);
    const initialProducts =
      storage.loadCatalogVersion() < CURRENT_CATALOG_VERSION
        ? DEFAULT_PRODUCTS
        : storage.loadProducts(DEFAULT_PRODUCTS);
    const stored = storage.loadVendorInventory([]);
    if (stored.length === 0) {
      return buildInitialVendorInventory(initialVendors, initialProducts);
    }
    const existingKeys = new Set(stored.map((i) => `${i.vendorId}__${i.productId}`));
    const backfill: VendorInventoryItem[] = [];
    initialVendors.forEach((v) => {
      initialProducts.forEach((p) => {
        if (!existingKeys.has(`${v.id}__${p.id}`)) {
          backfill.push({
            id: `${v.id}__${p.id}`,
            vendorId: v.id,
            productId: p.id,
            price: p.price,
            mrp: p.mrp,
            stock: p.stock,
            available: p.stock > 0,
          });
        }
      });
    });
    return backfill.length > 0 ? [...stored, ...backfill] : stored;
  });
  const [activeVendorId, setActiveVendorId] = useState<string>(() =>
    storage.loadActiveVendorId(DEFAULT_VENDORS[0].id)
  );
  const [vendorSessionId, setVendorSessionId] = useState<string | null>(() =>
    storage.loadVendorSessionId()
  );
  const [riderSessionId, setRiderSessionId] = useState<string | null>(() =>
    storage.loadRiderSessionId()
  );

  const [cart, setCart] = useState<CartItem[]>(() => storage.loadCart());
  const [selectedLocation, setSelectedLocation] = useState<SelectedLocation>(() =>
    storage.loadLocation(PRESET_LOCATIONS[0])
  );

  const [firebaseUserUid, setFirebaseUserUid] = useState<string | null>(null);
  const [isCloudAdmin, setIsCloudAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() =>
    storage.loadOtpProfile()
  );
  const [addresses, setAddresses] = useState<UserAddress[]>(() => storage.loadAddresses());
  const [orders, setOrders] = useState<Order[]>(() => storage.loadOrders());

  const [activeView, setActiveView] = useState<AppView>(() => getInitialView());
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [trackedOrderId, setTrackedOrderId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const navigate = (view: AppView) => {
    setActiveView(view);
    const nextHash =
      view === 'admin'
        ? '#/admin'
        : view === 'vendor'
        ? '#/vendor'
        : view === 'rider'
        ? '#/rider'
        : view === 'tracking'
        ? '#/tracking'
        : view === 'profile'
        ? '#/profile'
        : '#/';
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onHashChange = () => setActiveView(getInitialView());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2600);
  };

  // Persist local mirrors & mark catalog version upgraded
  useEffect(() => { storage.saveCatalogVersion(CURRENT_CATALOG_VERSION); }, []);
  useEffect(() => { storage.saveSettings(settings); }, [settings]);
  useEffect(() => { storage.saveCategories(categories); }, [categories]);
  useEffect(() => { storage.saveBanners(banners); }, [banners]);
  useEffect(() => { storage.saveProducts(products); }, [products]);
  useEffect(() => { storage.saveRiders(riders); }, [riders]);
  useEffect(() => { storage.saveRiderApplications(riderApplications); }, [riderApplications]);
  useEffect(() => { storage.saveCustomers(customers); }, [customers]);
  useEffect(() => { storage.saveAdminSession(isAdminAuthenticated); }, [isAdminAuthenticated]);
  useEffect(() => { storage.saveVendors(vendors); }, [vendors]);
  useEffect(() => { storage.saveVendorInventory(vendorInventory); }, [vendorInventory]);
  useEffect(() => { storage.saveActiveVendorId(activeVendorId); }, [activeVendorId]);
  useEffect(() => { storage.saveVendorSessionId(vendorSessionId); }, [vendorSessionId]);
  useEffect(() => { storage.saveRiderSessionId(riderSessionId); }, [riderSessionId]);
  useEffect(() => { storage.saveCart(cart); }, [cart]);
  useEffect(() => { storage.saveLocation(selectedLocation); }, [selectedLocation]);
  useEffect(() => { storage.saveAddresses(addresses); }, [addresses]);
  useEffect(() => { storage.saveOrders(orders); }, [orders]);
  useEffect(() => {
    if (!firebaseUserUid) storage.saveOtpProfile(userProfile);
  }, [userProfile, firebaseUserUid]);

  // Startup Firestore connectivity & public catalog load
  useEffect(() => {
    let active = true;
    (async () => {
      const ok = await testConnection();
      if (!ok || !active) return;
      try {
        const [cloudSettings, cloudCats, cloudBanners, cloudProducts] = await Promise.all([
          fetchStoreSettingsFromCloud().catch(() => null),
          fetchCategoriesFromCloud(false).catch(() => null),
          fetchBannersFromCloud(false).catch(() => null),
          fetchProductsFromCloud().catch(() => null),
        ]);
        if (!active) return;
        if (cloudSettings) setSettings(cloudSettings);
        if (cloudCats && cloudCats.length > 0) setCategories(cloudCats);
        // Only overwrite local upgraded seed catalog if cloud has at least 5 banners / 50 products
        if (cloudBanners && cloudBanners.length >= 5) setBanners(cloudBanners);
        if (cloudProducts && cloudProducts.length >= 50) setProducts(cloudProducts);
      } catch {
        // Retain local/seed catalog cleanly
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const admin = isVerifiedAdminEmail(fbUser.email, fbUser.emailVerified);
        setFirebaseUserUid(fbUser.uid);
        setIsCloudAdmin(admin);

        try {
          const [cloudProfile, cloudAddresses, cloudOrders] = await Promise.all([
            fetchUserProfileFromCloud(fbUser.uid).catch(() => null),
            fetchAddressesFromCloud(fbUser.uid).catch(() => []),
            fetchOrdersFromCloud(fbUser.uid, admin).catch(() => []),
          ]);

          const activeProfile = cloudProfile ?? {
            uid: fbUser.uid,
            fullName: fbUser.displayName || 'Customer',
            phone: '',
            phoneVerified: false,
            email: fbUser.email || undefined,
            authMode: 'firebase' as const,
          };
          if (!cloudProfile) {
            await upsertUserProfileInCloud(activeProfile).catch(() => undefined);
          }
          setUserProfile(activeProfile);

          // Record Google customer in Admin Customers directory
          const nowIso = new Date().toISOString();
          setCustomers((prev) => {
            const exists = prev.find((c) => c.uid === fbUser.uid);
            const rec: CustomerRecord = {
              uid: fbUser.uid,
              fullName: activeProfile.fullName,
              phone: activeProfile.phone || exists?.phone || '',
              email: activeProfile.email || fbUser.email || exists?.email,
              address: exists?.address,
              landmark: exists?.landmark,
              city: exists?.city,
              pinCode: exists?.pinCode,
              signupMethod: 'google',
              createdAt: exists?.createdAt ?? nowIso,
              updatedAt: nowIso,
            };
            return [rec, ...prev.filter((c) => c.uid !== fbUser.uid)];
          });

          if (cloudAddresses.length > 0) setAddresses(cloudAddresses);
          if (cloudOrders.length > 0) {
            setOrders((prev) => {
              const map = new Map<string, Order>();
              prev.forEach((o) => map.set(o.id, o));
              cloudOrders.forEach((o) => map.set(o.id, o));
              return Array.from(map.values()).sort(
                (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
              );
            });
          }

          if (admin) {
            const [adminCats, adminBanners, adminRiders, adminUsers] = await Promise.all([
              fetchCategoriesFromCloud(true).catch(() => null),
              fetchBannersFromCloud(true).catch(() => null),
              fetchRidersFromCloud().catch(() => null),
              fetchAllUsersFromCloud().catch(() => null),
            ]);
            if (adminCats && adminCats.length > 0) setCategories(adminCats);
            if (adminBanners && adminBanners.length >= 5) setBanners(adminBanners);
            if (adminRiders && adminRiders.length > 0) setRiders(adminRiders);
            if (adminUsers && adminUsers.length > 0) {
              setCustomers((prev) => {
                const map = new Map<string, CustomerRecord>();
                prev.forEach((c) => map.set(c.uid, c));
                adminUsers.forEach((u) => {
                  const old = map.get(u.uid);
                  map.set(u.uid, {
                    uid: u.uid,
                    fullName: u.fullName || old?.fullName || 'Customer',
                    phone: u.phone || old?.phone || '',
                    email: u.email || old?.email,
                    address: old?.address,
                    landmark: old?.landmark,
                    city: old?.city,
                    pinCode: old?.pinCode,
                    signupMethod: old?.signupMethod ?? 'google',
                    createdAt: u.createdAt ?? old?.createdAt ?? new Date().toISOString(),
                    updatedAt: u.updatedAt ?? new Date().toISOString(),
                  });
                });
                return Array.from(map.values());
              });
            }
          }
        } catch {
          // Graceful fallback to local state
        }
      } else {
        setFirebaseUserUid(null);
        setIsCloudAdmin(false);
        setUserProfile(storage.loadOtpProfile());
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const activeVendor = useMemo(
    () => vendors.find((v) => v.id === activeVendorId) ?? vendors[0] ?? null,
    [vendors, activeVendorId]
  );

  const sessionVendor = useMemo(
    () => (vendorSessionId ? vendors.find((v) => v.id === vendorSessionId) ?? null : null),
    [vendors, vendorSessionId]
  );

  // Merge active vendor's geo-fence and store branding into delivery settings
  const activeStoreSettings: StoreSettings = useMemo(() => {
    if (!activeVendor) return settings;
    return {
      ...settings,
      storeName: activeVendor.name,
      address: `${activeVendor.address}, ${activeVendor.city} ${activeVendor.pinCode}`,
      lat: activeVendor.lat,
      lng: activeVendor.lng,
      expressRadiusKm: activeVendor.expressRadiusKm,
      expressDeliveryMinutes: activeVendor.expressDeliveryMinutes,
      phone: activeVendor.phone,
    };
  }, [settings, activeVendor]);

  // Build storefront products strictly from the active vendor's separate inventory
  const activeVendorProducts: Product[] = useMemo(() => {
    if (!activeVendor) return products;
    const invMap = new Map<string, VendorInventoryItem>();
    vendorInventory.forEach((item) => {
      if (item.vendorId === activeVendor.id) {
        invMap.set(item.productId, item);
      }
    });

    const masterMerged: Product[] = [];
    products.forEach((p) => {
      const inv = invMap.get(p.id);
      if (inv && !inv.available) return;
      masterMerged.push({
        ...p,
        price: inv ? inv.price : p.price,
        mrp: inv ? inv.mrp : p.mrp,
        stock: inv ? inv.stock : p.stock,
        vendorId: activeVendor.id,
      });
    });

    const customItems: Product[] = vendorInventory
      .filter((item) => item.vendorId === activeVendor.id && item.isCustom && item.available)
      .map((inv) => ({
        id: inv.productId,
        name: inv.name ?? 'Store Special',
        description: inv.description ?? '',
        imageUrl: inv.imageUrl,
        artworkKey: inv.artworkKey ?? 'wrap',
        packSize: inv.packSize ?? '1 pc',
        mrp: inv.mrp,
        price: inv.price,
        stock: inv.stock,
        categories: inv.categories ?? ['others'],
        featured: Boolean(inv.featured),
        vendorId: activeVendor.id,
      }));

    return [...customItems, ...masterMerged];
  }, [activeVendor, products, vendorInventory]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartItemTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );
  const deliveryQuote = useMemo(
    () =>
      calculateDeliveryQuote(
        selectedLocation.lat,
        selectedLocation.lng,
        activeStoreSettings,
        cartItemTotal
      ),
    [selectedLocation, activeStoreSettings, cartItemTotal]
  );
  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled'),
    [orders]
  );
  const qtyByProductId = useMemo(() => {
    const map = new Map<string, number>();
    cart.forEach((c) => map.set(c.productId, c.quantity));
    return map;
  }, [cart]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeVendorProducts.filter((p) => {
      const catMatch = selectedCategory === 'all' || p.categories.includes(selectedCategory);
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.categories.some((c) => c.toLowerCase().includes(q))
      );
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    else if (sortBy === 'discount') {
      sorted.sort((a, b) => getDiscountPercent(b.mrp, b.price) - getDiscountPercent(a.mrp, a.price));
    } else {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return sorted;
  }, [activeVendorProducts, selectedCategory, searchQuery, sortBy]);

  const handleSelectVendorStore = (vendorId: string) => {
    if (vendorId === activeVendorId) return;
    setActiveVendorId(vendorId);
    if (cart.length > 0) {
      setCart([]);
      showToast('Switched store. Cart cleared for new vendor inventory.');
    } else {
      const chosen = vendors.find((v) => v.id === vendorId);
      if (chosen) showToast(`Shopping from ${chosen.name}`);
    }
  };

  // Cart Handlers
  const handleAddToCart = (product: Product) => {
    if (activeVendor && !activeVendor.isOpen) {
      showToast(`${activeVendor.name} is currently closed.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          vendorId: activeVendor?.id,
          name: product.name,
          packSize: product.packSize,
          price: product.price,
          mrp: product.mrp,
          quantity: 1,
          imageUrl: product.imageUrl,
          artworkKey: product.artworkKey,
        },
      ];
    });
  };

  const handleUpdateQty = (productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    const prod = activeVendorProducts.find((p) => p.id === productId);
    const maxStock = prod ? prod.stock : 99;
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId ? { ...i, quantity: Math.min(nextQty, maxStock) } : i
      )
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  };

  // Auth Handlers
  const handleVerifyOtp = (details: PhoneSignupDetails) => {
    const nowIso = new Date().toISOString();
    const uid = firebaseUserUid ?? `otp-${details.phone}`;
    const profile: UserProfile = {
      uid,
      fullName: details.fullName,
      phone: details.phone,
      phoneVerified: true,
      email: details.email ?? userProfile?.email,
      address: details.address,
      landmark: details.landmark,
      city: details.city,
      pinCode: details.pinCode,
      authMode: firebaseUserUid ? 'firebase' : 'otp-local',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setUserProfile(profile);
    storage.saveOtpProfile(profile);

    // Save address automatically for fast checkout
    const newAddr: UserAddress = {
      id: `addr-${Date.now().toString(36)}`,
      userId: uid,
      label: 'Home',
      fullName: details.fullName,
      phone: details.phone,
      line1: details.address,
      landmark: details.landmark,
      city: details.city,
      pinCode: details.pinCode,
      lat: selectedLocation.lat,
      lng: selectedLocation.lng,
      isDefault: true,
      createdAt: nowIso,
    };
    setAddresses((prev) => [newAddr, ...prev]);
    setSelectedLocation({
      label: 'Home',
      addressText: `${details.address}, ${details.city} - ${details.pinCode}`,
      pinCode: details.pinCode,
      lat: selectedLocation.lat,
      lng: selectedLocation.lng,
      source: 'address',
    });

    // Save in Admin Customers directory
    setCustomers((prev) => {
      const existing = prev.find((c) => c.uid === uid || c.phone === details.phone);
      const record: CustomerRecord = {
        uid,
        fullName: details.fullName,
        phone: details.phone,
        email: details.email,
        address: details.address,
        landmark: details.landmark,
        city: details.city,
        pinCode: details.pinCode,
        signupMethod: 'phone',
        createdAt: existing?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };
      return [record, ...prev.filter((c) => c.uid !== uid && c.phone !== details.phone)];
    });

    if (firebaseUserUid) {
      upsertUserProfileInCloud(profile).catch(() => undefined);
      saveAddressToCloud(firebaseUserUid, newAddr).catch(() => undefined);
    }
    showToast(`Welcome ${details.fullName}! Account & address saved.`);
  };

  const handleGoogleSignIn = async () => {
    await signInWithPopup(auth, googleProvider);
    showToast('Signed in with Google');
  };

  const handleLogout = async () => {
    if (firebaseUserUid) await signOut(auth).catch(() => undefined);
    storage.saveOtpProfile(null);
    setUserProfile(null);
    navigate('store');
    showToast('Signed out');
  };

  const handleSaveProfile = async (fullName: string, phone: string) => {
    if (!userProfile) return;
    const updated: UserProfile = {
      ...userProfile,
      fullName,
      phone,
      phoneVerified: phone.length === 10 ? userProfile.phoneVerified : false,
    };
    setUserProfile(updated);
    if (firebaseUserUid) await upsertUserProfileInCloud(updated);
    else storage.saveOtpProfile(updated);
  };

  const handleAddAddress = async (addr: Omit<UserAddress, 'id' | 'userId' | 'createdAt'>) => {
    const id = `addr-${Date.now().toString(36)}`;
    const uid = firebaseUserUid ?? userProfile?.uid ?? 'guest';
    const next: UserAddress = {
      ...addr,
      id,
      userId: uid,
      createdAt: new Date().toISOString(),
    };
    setAddresses((prev) => [next, ...prev]);
    if (firebaseUserUid) await saveAddressToCloud(firebaseUserUid, next);
    showToast('Address saved');
  };

  const handleDeleteAddress = async (id: string) => {
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    if (firebaseUserUid) await deleteAddressFromCloud(firebaseUserUid, id);
  };

  // Checkout / Place Order
  const handlePlaceOrder = async (payload: {
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    pinCode: string;
    paymentMethod: PaymentMethod;
  }) => {
    const nowIso = new Date().toISOString();
    const orderId = `ord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const orderNumber = `BL-${Math.floor(10000 + Math.random() * 90000)}`;
    const deliveryOtp = String(1000 + Math.floor(Math.random() * 9000));
    const itemTotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const quote = calculateDeliveryQuote(
      selectedLocation.lat,
      selectedLocation.lng,
      activeStoreSettings,
      itemTotal
    );

    const newOrder: Order = {
      id: orderId,
      orderNumber,
      userId: firebaseUserUid ?? userProfile?.uid ?? 'guest',
      vendorId: activeVendor?.id ?? 'vendor-main',
      vendorName: activeVendor?.name ?? settings.storeName,
      pickupAddress: activeVendor
        ? `${activeVendor.address}, ${activeVendor.city}`
        : settings.address,
      pickupLat: activeVendor?.lat ?? settings.lat,
      pickupLng: activeVendor?.lng ?? settings.lng,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      deliveryAddress: payload.deliveryAddress,
      pinCode: payload.pinCode,
      dropLat: selectedLocation.lat,
      dropLng: selectedLocation.lng,
      distanceKm: quote.distanceKm,
      deliveryMode: quote.mode,
      etaMinutes: quote.etaMinutes,
      items: cart.slice(0, 30).map((item) => ({
        productId: item.productId,
        name: item.name,
        packSize: item.packSize,
        price: item.price,
        quantity: item.quantity,
        ...(item.imageUrl ? { imageUrl: item.imageUrl } : {}),
        ...(item.artworkKey ? { artworkKey: item.artworkKey } : {}),
      })),
      itemTotal,
      deliveryFee: quote.deliveryFee,
      grandTotal: itemTotal + quote.deliveryFee,
      paymentMethod: payload.paymentMethod,
      status: 'Order Placed',
      deliveryOtp,
      otpVerified: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (firebaseUserUid) await createOrderInCloud(newOrder);

    setOrders((prev) => [newOrder, ...prev]);
    // Decrement stock ONLY inside the selected vendor's separate inventory
    if (activeVendor) {
      setVendorInventory((prev) =>
        prev.map((inv) => {
          if (inv.vendorId !== activeVendor.id) return inv;
          const bought = cart.find((c) => c.productId === inv.productId);
          if (!bought) return inv;
          return {
            ...inv,
            stock: Math.max(0, inv.stock - bought.quantity),
            updatedAt: nowIso,
          };
        })
      );
    }
    setCart([]);
    setCartOpen(false);
    setTrackedOrderId(newOrder.id);
    navigate('tracking');
    showToast(`Order ${orderNumber} sent to ${activeVendor?.name ?? 'store'}!`);
  };

  const isCloudOrder = (order?: Order) =>
    Boolean(order && order.userId && order.userId !== 'guest' && !order.userId.startsWith('otp-'));

  const handleCancelOrder = async (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: 'Cancelled', updatedAt: new Date().toISOString() } : o
      )
    );
    if (firebaseUserUid && isCloudOrder(target) && (isCloudAdmin || target?.userId === firebaseUserUid)) {
      await updateOrderStatusInCloud(orderId, 'Cancelled');
    }
    showToast('Order cancelled');
  };

  // Admin Handlers
  const handleSaveSettings = async (next: StoreSettings) => {
    setSettings(next);
    if (isCloudAdmin) await saveStoreSettingsToCloud(next);
  };

  const handleSaveProduct = async (
    product: Product,
    isNew: boolean,
    syncToAllVendors = true
  ) => {
    setProducts((prev) => {
      const idx = prev.findIndex((p) => p.id === product.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = product;
        return copy;
      }
      return [product, ...prev];
    });
    if (isNew && syncToAllVendors) {
      const clones: VendorInventoryItem[] = vendors.map((v) => ({
        id: `${v.id}__${product.id}`,
        vendorId: v.id,
        productId: product.id,
        price: product.price,
        mrp: product.mrp,
        stock: product.stock,
        available: product.stock > 0,
        updatedAt: new Date().toISOString(),
      }));
      setVendorInventory((prev) => {
        const existingIds = new Set(prev.map((i) => i.id));
        const additions = clones.filter((c) => !existingIds.has(c.id));
        return [...additions, ...prev];
      });
      if (isCloudAdmin) {
        for (const item of clones) {
          await upsertVendorInventoryInCloud(item).catch(() => undefined);
        }
      }
    }
    if (isCloudAdmin) await upsertProductInCloud(product, isNew);
  };

  const handleBulkImportProducts = async (items: Product[], syncToAllVendors: boolean) => {
    setProducts((prev) => [...items, ...prev]);
    if (syncToAllVendors) {
      const nowIso = new Date().toISOString();
      const clones: VendorInventoryItem[] = vendors.flatMap((v) =>
        items.map((product) => ({
          id: `${v.id}__${product.id}`,
          vendorId: v.id,
          productId: product.id,
          price: product.price,
          mrp: product.mrp,
          stock: product.stock,
          available: product.stock > 0,
          updatedAt: nowIso,
        }))
      );
      setVendorInventory((prev) => [...clones, ...prev]);
    }
    if (isCloudAdmin) {
      for (const product of items.slice(0, 50)) {
        await upsertProductInCloud(product, true).catch(() => undefined);
      }
    }
    showToast(`Imported ${items.length} products from Excel!`);
  };

  const handleDeleteProduct = async (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setVendorInventory((prev) => prev.filter((inv) => inv.productId !== productId));
    setCart((prev) => prev.filter((c) => c.productId !== productId));
    if (isCloudAdmin) await deleteProductInCloud(productId);
  };

  // Vendor & Multi-Vendor Inventory Handlers
  const handleSaveVendor = async (vendor: VendorStore, isNew: boolean) => {
    setVendors((prev) => {
      const exists = prev.some((v) => v.id === vendor.id);
      if (exists) return prev.map((v) => (v.id === vendor.id ? vendor : v));
      return [...prev, vendor];
    });
    if (isNew) {
      const cloned = buildVendorInventoryForStore(vendor.id, products);
      setVendorInventory((prev) => [...prev, ...cloned]);
      if (isCloudAdmin) {
        await upsertVendorInCloud(vendor).catch(() => undefined);
        for (const item of cloned) {
          await upsertVendorInventoryInCloud(item).catch(() => undefined);
        }
      }
    } else if (isCloudAdmin) {
      await upsertVendorInCloud(vendor).catch(() => undefined);
    }
  };

  const handleDeleteVendor = async (vendorId: string) => {
    setVendors((prev) => prev.filter((v) => v.id !== vendorId));
    setVendorInventory((prev) => prev.filter((i) => i.vendorId !== vendorId));
    if (activeVendorId === vendorId) {
      const remaining = vendors.find((v) => v.id !== vendorId);
      if (remaining) setActiveVendorId(remaining.id);
    }
    if (vendorSessionId === vendorId) setVendorSessionId(null);
    if (isCloudAdmin) await deleteVendorInCloud(vendorId).catch(() => undefined);
  };

  const handleSyncMasterToVendor = async (vendorId: string) => {
    const existingForVendor = vendorInventory.filter((i) => i.vendorId === vendorId);
    const merged = buildVendorInventoryForStore(vendorId, products, existingForVendor);
    const customForVendor = existingForVendor.filter((i) => i.isCustom);
    setVendorInventory((prev) => [
      ...prev.filter((i) => i.vendorId !== vendorId),
      ...customForVendor,
      ...merged,
    ]);
    if (isCloudAdmin) {
      for (const item of merged) {
        await upsertVendorInventoryInCloud(item).catch(() => undefined);
      }
    }
  };

  const handleUpdateVendorInventory = async (item: VendorInventoryItem) => {
    setVendorInventory((prev) => {
      const exists = prev.some((i) => i.id === item.id);
      if (exists) return prev.map((i) => (i.id === item.id ? item : i));
      return [item, ...prev];
    });
    if (isCloudAdmin) {
      await upsertVendorInventoryInCloud(item).catch(() => undefined);
    }
  };

  const handleAddCustomVendorProduct = async (_vendorId: string, item: VendorInventoryItem) => {
    setVendorInventory((prev) => [item, ...prev]);
    if (isCloudAdmin) {
      await upsertVendorInventoryInCloud(item).catch(() => undefined);
    }
  };

  const handleDeleteVendorInventoryItem = async (invId: string) => {
    setVendorInventory((prev) => prev.filter((i) => i.id !== invId));
  };

  const handleSaveCategory = async (category: Category) => {
    setCategories((prev) => {
      const exists = prev.some((c) => c.id === category.id);
      if (exists) return prev.map((c) => (c.id === category.id ? category : c));
      return [...prev, category];
    });
    if (isCloudAdmin) await upsertCategoryInCloud(category);
  };

  const handleDeleteCategory = async (categoryId: string) => {
    const target = categories.find((c) => c.id === categoryId);
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    if (target && selectedCategory === target.slug) setSelectedCategory('all');
    if (isCloudAdmin) await deleteCategoryInCloud(categoryId);
  };

  const handleSaveBanner = async (banner: Banner) => {
    setBanners((prev) => {
      const exists = prev.some((b) => b.id === banner.id);
      if (exists) return prev.map((b) => (b.id === banner.id ? banner : b));
      return [...prev, banner];
    });
    if (isCloudAdmin) await upsertBannerInCloud(banner);
  };

  const handleDeleteBanner = async (bannerId: string) => {
    setBanners((prev) => prev.filter((b) => b.id !== bannerId));
    if (isCloudAdmin) await deleteBannerInCloud(bannerId);
  };

  const handleSaveRider = async (rider: Rider, isNew: boolean) => {
    setRiders((prev) => {
      const exists = prev.some((r) => r.id === rider.id);
      if (exists) return prev.map((r) => (r.id === rider.id ? rider : r));
      return [rider, ...prev];
    });
    if (isCloudAdmin) await upsertRiderInCloud(rider, isNew);
  };

  const handleDeleteRider = async (riderId: string) => {
    setRiders((prev) => prev.filter((r) => r.id !== riderId));
    if (isCloudAdmin) await deleteRiderInCloud(riderId);
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o
      )
    );
    if ((status === 'Delivered' || status === 'Cancelled') && targetOrder?.riderId) {
      const r = riders.find((item) => item.id === targetOrder.riderId);
      if (r && r.status === 'On Delivery') {
        handleSaveRider({ ...r, status: 'Available' }, false).catch(() => undefined);
      }
    }
    if (isCloudAdmin && isCloudOrder(targetOrder)) {
      await updateOrderStatusInCloud(orderId, status);
    }
  };

  const handleAssignRider = async (orderId: string, riderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    const rider = riders.find((r) => r.id === riderId);
    const nowIso = new Date().toISOString();
    const initialLat =
      rider?.lat ?? (order.pickupLat ? order.pickupLat - 0.0025 : 24.1642);
    const initialLng =
      rider?.lng ?? (order.pickupLng ? order.pickupLng - 0.003 : 85.8532);

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              riderId: rider?.id,
              riderName: rider?.name,
              riderPhone: rider?.phone,
              riderVehicle: rider?.vehicle,
              riderLat: rider ? initialLat : undefined,
              riderLng: rider ? initialLng : undefined,
              riderStage: rider ? 'heading_to_shop' : undefined,
              locationUpdatedAt: rider ? nowIso : undefined,
              updatedAt: nowIso,
            }
          : o
      )
    );

    if (rider) {
      handleSaveRider(
        {
          ...rider,
          status: 'On Delivery',
          lat: initialLat,
          lng: initialLng,
          lastLocationUpdatedAt: nowIso,
        },
        false
      ).catch(() => undefined);
    }

    if (isCloudAdmin && isCloudOrder(order)) {
      await updateOrderStatusInCloud(
        orderId,
        order.status,
        rider
          ? {
              id: rider.id,
              name: rider.name,
              phone: rider.phone,
              vehicle: rider.vehicle,
              lat: initialLat,
              lng: initialLng,
              stage: 'heading_to_shop',
              locationUpdatedAt: nowIso,
            }
          : null
      );
    }
  };

  const handleUpdateRiderLocation = async (
    riderId: string,
    lat: number,
    lng: number,
    orderId?: string,
    stage?: RiderStage
  ) => {
    const nowIso = new Date().toISOString();
    setRiders((prev) =>
      prev.map((r) =>
        r.id === riderId ? { ...r, lat, lng, lastLocationUpdatedAt: nowIso } : r
      )
    );
    setOrders((prev) =>
      prev.map((o) => {
        const isMatch = orderId ? o.id === orderId : o.riderId === riderId;
        if (!isMatch || o.status === 'Delivered' || o.status === 'Cancelled') return o;
        return {
          ...o,
          riderLat: lat,
          riderLng: lng,
          riderStage: stage ?? o.riderStage,
          locationUpdatedAt: nowIso,
          updatedAt: nowIso,
        };
      })
    );
    const riderObj = riders.find((r) => r.id === riderId);
    if (isCloudAdmin && riderObj) {
      await upsertRiderInCloud(
        { ...riderObj, lat, lng, lastLocationUpdatedAt: nowIso },
        false
      ).catch(() => undefined);
    }
    if (orderId) {
      const targetOrder = orders.find((o) => o.id === orderId);
      if (isCloudAdmin && isCloudOrder(targetOrder)) {
        await updateOrderStatusInCloud(orderId, targetOrder!.status, {
          lat,
          lng,
          ...(stage ? { stage } : {}),
          locationUpdatedAt: nowIso,
        }).catch(() => undefined);
      }
    }
  };

  const handleAdvanceOrderStage = async (orderId: string, nextStage: RiderStage) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    const nowIso = new Date().toISOString();
    const nextStatus: OrderStatus =
      nextStage === 'delivered'
        ? 'Delivered'
        : nextStage === 'out_for_delivery'
        ? 'Out for Delivery'
        : target.status;
    const nextLat =
      nextStage === 'at_shop'
        ? target.pickupLat ?? 24.1656
        : nextStage === 'delivered'
        ? target.dropLat ?? 24.1728
        : target.riderLat ?? target.pickupLat ?? 24.1656;
    const nextLng =
      nextStage === 'at_shop'
        ? target.pickupLng ?? 85.8555
        : nextStage === 'delivered'
        ? target.dropLng ?? 85.8648
        : target.riderLng ?? target.pickupLng ?? 85.8555;

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: nextStatus,
              riderStage: nextStage,
              riderLat: nextLat,
              riderLng: nextLng,
              locationUpdatedAt: nowIso,
              updatedAt: nowIso,
            }
          : o
      )
    );

    if (target.riderId) {
      setRiders((prev) =>
        prev.map((r) =>
          r.id === target.riderId
            ? {
                ...r,
                lat: nextLat,
                lng: nextLng,
                status: nextStage === 'delivered' ? 'Available' : 'On Delivery',
                lastLocationUpdatedAt: nowIso,
              }
            : r
        )
      );
    }

    if (isCloudAdmin && isCloudOrder(target)) {
      await updateOrderStatusInCloud(orderId, nextStatus, {
        lat: nextLat,
        lng: nextLng,
        stage: nextStage,
        locationUpdatedAt: nowIso,
      }).catch(() => undefined);
    }
  };

  const handleVerifyDeliveryOtp = async (
    orderId: string,
    otp: string
  ): Promise<{ ok: boolean; message: string }> => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return { ok: false, message: 'Order not found.' };
    if (target.deliveryOtp && otp.trim() !== target.deliveryOtp.trim()) {
      return { ok: false, message: 'Invalid OTP! Ask customer for the exact 4-digit Delivery OTP.' };
    }
    const nowIso = new Date().toISOString();
    const dropLat = target.dropLat ?? target.riderLat ?? 24.1728;
    const dropLng = target.dropLng ?? target.riderLng ?? 85.8648;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'Delivered',
              otpVerified: true,
              deliveredAt: nowIso,
              riderStage: 'delivered',
              riderLat: dropLat,
              riderLng: dropLng,
              locationUpdatedAt: nowIso,
              updatedAt: nowIso,
            }
          : o
      )
    );
    if (target.riderId) {
      setRiders((prev) =>
        prev.map((r) =>
          r.id === target.riderId
            ? { ...r, status: 'Available', lat: dropLat, lng: dropLng, lastLocationUpdatedAt: nowIso }
            : r
        )
      );
    }
    if (isCloudAdmin && isCloudOrder(target)) {
      await updateOrderStatusInCloud(orderId, 'Delivered', {
        lat: dropLat,
        lng: dropLng,
        stage: 'delivered',
        otpVerified: true,
        deliveredAt: nowIso,
        locationUpdatedAt: nowIso,
      }).catch(() => undefined);
    }
    return { ok: true, message: `OTP verified! ${target.orderNumber} auto-marked Delivered.` };
  };

  const handleSubmitRiderApplication = async (
    payload: Omit<RiderApplication, 'id' | 'status' | 'createdAt' | 'updatedAt'>
  ): Promise<RiderApplication> => {
    const nowIso = new Date().toISOString();
    const app: RiderApplication = {
      ...payload,
      id: `rapp-${Date.now().toString(36)}`,
      status: 'Pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setRiderApplications((prev) => [app, ...prev]);
    showToast('Application submitted! Waiting for Admin approval.');
    return app;
  };

  const handleApproveRiderApplication = async (appId: string): Promise<Rider | null> => {
    const app = riderApplications.find((a) => a.id === appId);
    if (!app) return null;
    const nowIso = new Date().toISOString();
    const nextNum = 101 + riders.length;
    const riderCode = `RDR-${nextNum}`;
    const newRider: Rider = {
      id: `rider-${sanitizeId(app.fullName, 'r')}-${Date.now().toString(36).slice(-3)}`,
      riderCode,
      name: app.fullName,
      phone: app.phone,
      address: app.address,
      aadhaarNumber: app.aadhaarNumber,
      bikeNumber: app.bikeNumber,
      vehicle: `${app.vehicleType} · ${app.bikeNumber}`,
      zone: app.zone,
      loginPin: app.pin,
      status: 'Available',
      active: true,
      lat: settings.lat,
      lng: settings.lng,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setRiders((prev) => [newRider, ...prev]);
    setRiderApplications((prev) =>
      prev.map((a) =>
        a.id === appId
          ? { ...a, status: 'Approved', riderId: newRider.id, riderCode, updatedAt: nowIso }
          : a
      )
    );
    if (isCloudAdmin) {
      await upsertRiderInCloud(newRider, true).catch(() => undefined);
    }
    return newRider;
  };

  const handleRejectRiderApplication = async (appId: string): Promise<void> => {
    const nowIso = new Date().toISOString();
    setRiderApplications((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, status: 'Rejected', updatedAt: nowIso } : a))
    );
  };

  const handleAdminCredentialLogin = (id: string, pass: string): boolean => {
    if (id.trim() === '9572337454' && pass === 'Chandan01') {
      setIsAdminAuthenticated(true);
      showToast('Welcome Main Admin!');
      return true;
    }
    return false;
  };

  const handleAdminLogout = async () => {
    setIsAdminAuthenticated(false);
    if (isCloudAdmin) {
      await signOut(auth).catch(() => undefined);
    }
    navigate('store');
    showToast('Signed out of Admin Panel');
  };

  const handleSeedCloud = async () => {
    await seedCatalogToCloud(settings, categories, banners, products);
    for (const rider of riders) {
      await upsertRiderInCloud(rider, false);
    }
    for (const vendor of vendors) {
      await upsertVendorInCloud(vendor).catch(() => undefined);
    }
    for (const inv of vendorInventory.filter((i) => !i.isCustom)) {
      await upsertVendorInventoryInCloud(inv).catch(() => undefined);
    }
  };

  const sessionRider = useMemo(
    () => (riderSessionId ? riders.find((r) => r.id === riderSessionId) ?? null : null),
    [riders, riderSessionId]
  );

  // RENDER SEPARATE DELIVERY PARTNER APP AT #/rider
  if (activeView === 'rider') {
    return (
      <RiderDashboard
        riders={riders}
        riderApplications={riderApplications}
        activeRider={sessionRider}
        orders={orders}
        onLoginRider={(id) => {
          setRiderSessionId(id);
          showToast('Signed into Delivery Partner App');
        }}
        onLogoutRider={() => {
          setRiderSessionId(null);
          showToast('Signed out of Rider App');
        }}
        onSubmitRiderApplication={handleSubmitRiderApplication}
        onBackToStore={() => navigate('store')}
        onUpdateRiderLocation={handleUpdateRiderLocation}
        onAdvanceOrderStage={handleAdvanceOrderStage}
        onVerifyDeliveryOtp={handleVerifyDeliveryOtp}
      />
    );
  }

  // RENDER SEPARATE STANDALONE PARTNER SHOP PORTAL AT #/vendor
  if (activeView === 'vendor') {
    return (
      <VendorDashboard
        vendors={vendors}
        activeVendor={sessionVendor}
        categories={categories}
        masterProducts={products}
        vendorInventory={vendorInventory}
        orders={orders}
        onLoginVendor={(id) => {
          setVendorSessionId(id);
          showToast('Signed into Partner Shop Portal');
        }}
        onLogoutVendor={() => {
          setVendorSessionId(null);
          showToast('Signed out of Partner Shop Portal');
        }}
        onRegisterShop={async (shop) => {
          await handleSaveVendor(shop, true);
          showToast(`${shop.name} is now listed on Balinki!`);
        }}
        onBackToStore={() => navigate('store')}
        onUpdateVendorProfile={(v) => handleSaveVendor(v, false)}
        onUpdateInventoryItem={handleUpdateVendorInventory}
        onAddCustomProduct={handleAddCustomVendorProduct}
        onDeleteCustomProduct={handleDeleteVendorInventoryItem}
        onUpdateOrderStatus={handleUpdateOrderStatus}
      />
    );
  }

  // RENDER SEPARATE STANDALONE ADMIN PANEL AT #/admin
  if (activeView === 'admin') {
    return (
      <AdminDashboard
        settings={settings}
        categories={categories}
        banners={banners}
        products={products}
        orders={orders}
        customers={customers}
        riders={riders}
        riderApplications={riderApplications}
        vendors={vendors}
        vendorInventory={vendorInventory}
        isCloudAdmin={isCloudAdmin}
        isAdminAuthenticated={isAdminAuthenticated}
        onAdminCredentialLogin={handleAdminCredentialLogin}
        onAdminLogout={handleAdminLogout}
        onBackToStore={() => navigate('store')}
        onOpenVendorPortal={() => navigate('vendor')}
        onOpenRiderApp={() => navigate('rider')}
        onSignInAdmin={handleGoogleSignIn}
        onSeedCloud={handleSeedCloud}
        onSaveSettings={handleSaveSettings}
        onSaveProduct={handleSaveProduct}
        onBulkImportProducts={handleBulkImportProducts}
        onDeleteProduct={handleDeleteProduct}
        onSaveCategory={handleSaveCategory}
        onDeleteCategory={handleDeleteCategory}
        onSaveBanner={handleSaveBanner}
        onDeleteBanner={handleDeleteBanner}
        onUpdateOrderStatus={handleUpdateOrderStatus}
        onAssignRider={handleAssignRider}
        onSaveRider={handleSaveRider}
        onDeleteRider={handleDeleteRider}
        onApproveRiderApplication={handleApproveRiderApplication}
        onRejectRiderApplication={handleRejectRiderApplication}
        onSaveVendor={handleSaveVendor}
        onDeleteVendor={handleDeleteVendor}
        onSyncMasterToVendor={handleSyncMasterToVendor}
      />
    );
  }

  const activeCategoryName =
    selectedCategory === 'all'
      ? 'All Products'
      : categories.find((c) => c.slug === selectedCategory)?.name ?? sanitizeId(selectedCategory);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFBF7] text-[#0B1C3D]">
      <Header
        activeView={activeView}
        onNavigate={navigate}
        location={selectedLocation}
        deliveryQuote={deliveryQuote}
        onOpenLocationModal={() => setLocationModalOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        userProfile={userProfile}
        onOpenAuthModal={() => setAuthOpen(true)}
        cartCount={cartCount}
        cartTotal={cartItemTotal + deliveryQuote.deliveryFee}
        onOpenCart={() => setCartOpen(true)}
        activeOrderCount={activeOrders.length}
      />

      <main className="flex-1">
        {activeView === 'store' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-16 space-y-6">
            <HeroCarousel
              banners={banners}
              expressLabel={deliveryQuote.etaLabel}
              isExpress={deliveryQuote.isExpress}
              onSelectCategory={(slug) => {
                setSelectedCategory(slug);
                document.getElementById('catalog-grid')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            <CategoryBar
              categories={categories}
              selectedSlug={selectedCategory}
              onSelect={setSelectedCategory}
            />

            {/* Partner Shops Marketplace Selector */}
            <div className="bg-white rounded-2xl border border-orange-200/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-[#F97316]" />
                  <h2 className="font-display text-sm font-bold text-[#0B2A6B]">
                    Listed Partner Shops Near You
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('vendor')}
                  className="text-xs font-bold text-[#EA580C] hover:underline whitespace-nowrap"
                >
                  + List Your Shop on Balinki
                </button>
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {vendors.map((v) => {
                  const selected = v.id === activeVendor?.id;
                  const dist = haversineDistanceKm(
                    v.lat,
                    v.lng,
                    selectedLocation.lat,
                    selectedLocation.lng
                  );
                  const express = dist <= v.expressRadiusKm;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVendorStore(v.id)}
                      className={`min-w-[235px] flex-1 text-left px-3.5 py-2.5 rounded-xl border transition-colors ${
                        selected
                          ? 'bg-[#0B2A6B] border-[#0B2A6B] text-white shadow-sm'
                          : 'bg-[#FFFBF7] border-orange-200/80 text-[#0B1C3D] hover:border-[#F97316]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold truncate">{v.name}</p>
                        <span
                          className={`text-[10px] font-bold shrink-0 ${
                            v.isOpen
                              ? selected
                                ? 'text-amber-300'
                                : 'text-emerald-700'
                              : 'text-zinc-400'
                          }`}
                        >
                          {v.isOpen ? 'Instant Ready' : 'Closed'}
                        </span>
                      </div>
                      <p
                        className={`text-[10px] mt-0.5 truncate ${
                          selected ? 'text-blue-200' : 'text-zinc-500'
                        }`}
                      >
                        {v.shopCategory || 'Local Partner Shop'}
                      </p>
                      <p
                        className={`text-[11px] mt-0.5 tabular-nums truncate ${
                          selected ? 'text-blue-100' : 'text-zinc-600'
                        }`}
                      >
                        {dist.toFixed(1)} km ·{' '}
                        {express ? `Balinki Express ${v.expressDeliveryMinutes}m` : 'Standard'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Geo-Fence Status Strip */}
            <div className="rounded-xl bg-white border border-orange-200/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm min-w-0">
                <MapPin
                  className={`w-4 h-4 shrink-0 ${
                    deliveryQuote.isExpress ? 'text-[#F97316]' : 'text-[#0B2A6B]'
                  }`}
                />
                <span className="font-bold text-[#0B2A6B] whitespace-nowrap">
                  {deliveryQuote.isExpress
                    ? `Express ${activeStoreSettings.expressDeliveryMinutes}-min delivery active`
                    : 'Standard delivery mode'}
                </span>
                <span className="hidden md:inline text-zinc-500 truncate">
                  · {deliveryQuote.notice}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="text-xs font-bold text-[#EA580C] hover:underline whitespace-nowrap shrink-0"
              >
                Check location ({deliveryQuote.distanceKm.toFixed(1)} km)
              </button>
            </div>

            {activeOrders.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTrackedOrderId(activeOrders[0].id);
                  navigate('tracking');
                }}
                className="w-full text-left rounded-xl bg-[#0B2A6B] text-white px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#123784] transition-colors shadow-sm"
              >
                <div className="flex items-center gap-2.5 text-xs sm:text-sm min-w-0">
                  <Truck className="w-4 h-4 text-[#F97316] shrink-0" />
                  <span className="font-semibold truncate">
                    Order {activeOrders[0].orderNumber}: {activeOrders[0].status}
                    {activeOrders[0].riderName ? ` · Rider: ${activeOrders[0].riderName}` : ''}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 whitespace-nowrap shrink-0">
                  Track Live <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            )}

            <section id="catalog-grid" className="scroll-mt-24 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B2A6B]">
                    {searchQuery ? `Results for “${searchQuery}”` : activeCategoryName}
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                    {filteredProducts.length} items available at{' '}
                    {activeVendor?.name ?? 'Balinki Store'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="sort-select" className="text-xs text-zinc-500 hidden sm:inline">
                    Sort by
                  </label>
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="h-9 px-3 rounded-lg border border-orange-200 bg-white text-xs font-semibold text-[#0B2A6B] focus:outline-none focus:border-[#F97316]"
                  >
                    <option value="featured">Featured</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="discount">Biggest Discount</option>
                  </select>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-orange-200/70 py-16 px-6 text-center">
                  <p className="text-base font-bold text-[#0B2A6B]">No matching products found</p>
                  <p className="text-sm text-zinc-500 mt-1">
                    Try another keyword or clear the category filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                    }}
                    className="mt-5 px-5 py-2 rounded-lg bg-[#F97316] text-white text-xs font-bold hover:bg-[#EA580C]"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-5">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      quantity={qtyByProductId.get(product.id) ?? 0}
                      onAdd={handleAddToCart}
                      onUpdateQty={handleUpdateQty}
                      onInspect={setInspectedProduct}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeView === 'tracking' && (
          <OrderTrackingView
            orders={orders}
            selectedOrderId={trackedOrderId}
            settings={settings}
            onSelectOrder={setTrackedOrderId}
            onBackToStore={() => navigate('store')}
            onCancelOrder={handleCancelOrder}
          />
        )}

        {activeView === 'profile' && (
          <ProfileView
            profile={userProfile}
            addresses={addresses}
            orders={orders}
            settings={settings}
            onBackToStore={() => navigate('store')}
            onOpenAuthModal={() => setAuthOpen(true)}
            onSaveProfile={handleSaveProfile}
            onAddAddress={handleAddAddress}
            onDeleteAddress={handleDeleteAddress}
            onUseAddressForDelivery={setSelectedLocation}
            onTrackOrder={(id) => {
              setTrackedOrderId(id);
              navigate('tracking');
            }}
            onLogout={handleLogout}
          />
        )}
      </main>

      {/* Brand Footer with Separate Admin Portal Link */}
      <footer className="bg-white border-t border-orange-200/80 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 text-xs text-zinc-500">
          <div className="flex items-center gap-3.5">
            <img
              src={BRAND_LOGO_URL}
              alt="Balinki Stationery and Gift Shop"
              className="h-10 w-auto object-contain"
            />
            <div>
              <p className="font-display text-sm font-bold text-[#0B2A6B]">
                {settings.storeName}
              </p>
              <p className="mt-0.5">{settings.address}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-semibold text-[#0B2A6B]">
            <button type="button" onClick={() => navigate('store')} className="hover:text-[#EA580C]">
              Shop
            </button>
            <button type="button" onClick={() => navigate('tracking')} className="hover:text-[#EA580C]">
              Track Order
            </button>
            <button type="button" onClick={() => navigate('profile')} className="hover:text-[#EA580C]">
              Account
            </button>
            <a
              href="#/vendor"
              onClick={(e) => {
                e.preventDefault();
                navigate('vendor');
              }}
              className="inline-flex items-center gap-1 text-[#0B2A6B] hover:text-[#EA580C]"
            >
              <Store className="w-3.5 h-3.5" />
              Partner Shops
            </a>
            <a
              href="#/rider"
              onClick={(e) => {
                e.preventDefault();
                navigate('rider');
              }}
              className="inline-flex items-center gap-1 text-emerald-700 hover:underline"
            >
              <Bike className="w-3.5 h-3.5" />
              Rider App
            </a>
            <a
              href="#/admin"
              onClick={(e) => {
                e.preventDefault();
                navigate('admin');
              }}
              className="inline-flex items-center gap-1 text-[#EA580C] hover:underline"
            >
              <Lock className="w-3.5 h-3.5" />
              Admin Dispatch
            </a>
            <span className="font-mono text-zinc-500 font-normal">+{settings.phone}</span>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Cart Pill */}
      {activeView === 'store' && cartCount > 0 && !cartOpen && (
        <div className="fixed bottom-4 inset-x-4 z-30 sm:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full h-12 px-4 rounded-xl bg-[#F97316] text-white shadow-lg flex items-center justify-between text-sm font-bold"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              <span className="font-mono tabular-nums">{cartCount} items</span>
            </span>
            <span className="flex items-center gap-2 font-mono tabular-nums">
              {formatINR(cartItemTotal + deliveryQuote.deliveryFee)}
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}

      <ProductDetailModal
        product={inspectedProduct}
        categories={categories}
        quantity={inspectedProduct ? qtyByProductId.get(inspectedProduct.id) ?? 0 : 0}
        deliveryQuote={deliveryQuote}
        onClose={() => setInspectedProduct(null)}
        onAdd={handleAddToCart}
        onUpdateQty={handleUpdateQty}
      />

      <LocationModal
        open={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        settings={activeStoreSettings}
        selectedLocation={selectedLocation}
        savedAddresses={addresses}
        onSelectLocation={setSelectedLocation}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        settings={activeStoreSettings}
        location={selectedLocation}
        deliveryQuote={deliveryQuote}
        userProfile={userProfile}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onOpenLocationModal={() => setLocationModalOpen(true)}
        onOpenAuthModal={() => setAuthOpen(true)}
        onPlaceOrder={handlePlaceOrder}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onVerifyOtpSuccess={handleVerifyOtp}
        onGoogleSignIn={handleGoogleSignIn}
      />

      {toast && authReady && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#0B2A6B] text-white text-xs font-semibold shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
