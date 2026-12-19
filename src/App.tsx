import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { ArrowRight, Lock, MapPin, ShoppingBag, Truck } from 'lucide-react';
import {
  BRAND_LOGO_URL,
  DEFAULT_BANNERS,
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_RIDERS,
  DEFAULT_STORE_SETTINGS,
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
  fetchAddressesFromCloud,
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
} from './lib/firestoreSync';
import { calculateDeliveryQuote, formatINR, getDiscountPercent, PRESET_LOCATIONS } from './lib/geo';
import { sanitizeId, storage } from './lib/storage';
import type {
  AppView,
  Banner,
  CartItem,
  Category,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  Rider,
  SelectedLocation,
  StoreSettings,
  UserAddress,
  UserProfile,
} from './types';
import { Header } from './components/Header';
import { HeroCarousel } from './components/HeroCarousel';
import { CategoryBar } from './components/CategoryBar';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { LocationModal } from './components/LocationModal';
import { CartDrawer } from './components/CartDrawer';
import { AuthModal } from './components/AuthModal';
import { OrderTrackingView } from './components/OrderTrackingView';
import { ProfileView } from './components/ProfileView';
import { AdminDashboard } from './components/AdminDashboard';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount';

function getInitialView(): AppView {
  const hash = window.location.hash.toLowerCase();
  if (hash === '#/admin' || hash === '#admin') return 'admin';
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
  const [banners, setBanners] = useState<Banner[]>(() =>
    storage.loadBanners(DEFAULT_BANNERS)
  );
  const [products, setProducts] = useState<Product[]>(() =>
    storage.loadProducts(DEFAULT_PRODUCTS)
  );
  const [riders, setRiders] = useState<Rider[]>(() =>
    storage.loadRiders(DEFAULT_RIDERS)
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

  // Persist local mirrors
  useEffect(() => { storage.saveSettings(settings); }, [settings]);
  useEffect(() => { storage.saveCategories(categories); }, [categories]);
  useEffect(() => { storage.saveBanners(banners); }, [banners]);
  useEffect(() => { storage.saveProducts(products); }, [products]);
  useEffect(() => { storage.saveRiders(riders); }, [riders]);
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
        if (cloudBanners && cloudBanners.length > 0) setBanners(cloudBanners);
        if (cloudProducts && cloudProducts.length > 0) setProducts(cloudProducts);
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

          if (cloudProfile) {
            setUserProfile(cloudProfile);
          } else {
            const initialProfile: UserProfile = {
              uid: fbUser.uid,
              fullName: fbUser.displayName || 'Customer',
              phone: '',
              phoneVerified: false,
              email: fbUser.email || undefined,
              authMode: 'firebase',
            };
            await upsertUserProfileInCloud(initialProfile).catch(() => undefined);
            setUserProfile(initialProfile);
          }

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
            const [adminCats, adminBanners, adminRiders] = await Promise.all([
              fetchCategoriesFromCloud(true).catch(() => null),
              fetchBannersFromCloud(true).catch(() => null),
              fetchRidersFromCloud().catch(() => null),
            ]);
            if (adminCats && adminCats.length > 0) setCategories(adminCats);
            if (adminBanners && adminBanners.length > 0) setBanners(adminBanners);
            if (adminRiders && adminRiders.length > 0) setRiders(adminRiders);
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

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartItemTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );
  const deliveryQuote = useMemo(
    () => calculateDeliveryQuote(selectedLocation.lat, selectedLocation.lng, settings, cartItemTotal),
    [selectedLocation, settings, cartItemTotal]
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
    const list = products.filter((p) => {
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
  }, [products, selectedCategory, searchQuery, sortBy]);

  // Cart Handlers
  const handleAddToCart = (product: Product) => {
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
    const prod = products.find((p) => p.id === productId);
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
  const handleVerifyOtp = (phone: string, fullName: string) => {
    const profile: UserProfile = {
      uid: firebaseUserUid ?? `otp-${phone}`,
      fullName,
      phone,
      phoneVerified: true,
      email: userProfile?.email,
      authMode: firebaseUserUid ? 'firebase' : 'otp-local',
    };
    setUserProfile(profile);
    storage.saveOtpProfile(profile);
    if (firebaseUserUid) {
      upsertUserProfileInCloud(profile).catch(() => undefined);
    }
    showToast(`Logged in as ${fullName}`);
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
    const itemTotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const quote = calculateDeliveryQuote(selectedLocation.lat, selectedLocation.lng, settings, itemTotal);

    const newOrder: Order = {
      id: orderId,
      orderNumber,
      userId: firebaseUserUid ?? userProfile?.uid ?? 'guest',
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      deliveryAddress: payload.deliveryAddress,
      pinCode: payload.pinCode,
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
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (firebaseUserUid) await createOrderInCloud(newOrder);

    setOrders((prev) => [newOrder, ...prev]);
    setProducts((prev) =>
      prev.map((p) => {
        const bought = cart.find((c) => c.productId === p.id);
        return bought ? { ...p, stock: Math.max(0, p.stock - bought.quantity) } : p;
      })
    );
    setCart([]);
    setCartOpen(false);
    setTrackedOrderId(newOrder.id);
    navigate('tracking');
    showToast(`Order ${orderNumber} placed!`);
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

  const handleSaveProduct = async (product: Product, isNew: boolean) => {
    setProducts((prev) => {
      const idx = prev.findIndex((p) => p.id === product.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = product;
        return copy;
      }
      return [product, ...prev];
    });
    if (isCloudAdmin) await upsertProductInCloud(product, isNew);
  };

  const handleDeleteProduct = async (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((c) => c.productId !== productId));
    if (isCloudAdmin) await deleteProductInCloud(productId);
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
    const nextStatus: OrderStatus =
      rider && order.status === 'Order Placed' ? 'Packed' : order.status;

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: nextStatus,
              riderId: rider?.id,
              riderName: rider?.name,
              riderPhone: rider?.phone,
              riderVehicle: rider?.vehicle,
              updatedAt: new Date().toISOString(),
            }
          : o
      )
    );

    if (rider) {
      handleSaveRider({ ...rider, status: 'On Delivery' }, false).catch(() => undefined);
    }

    if (isCloudAdmin && isCloudOrder(order)) {
      await updateOrderStatusInCloud(
        orderId,
        nextStatus,
        rider
          ? { id: rider.id, name: rider.name, phone: rider.phone, vehicle: rider.vehicle }
          : null
      );
    }
  };

  const handleSeedCloud = async () => {
    await seedCatalogToCloud(settings, categories, banners, products);
    for (const rider of riders) {
      await upsertRiderInCloud(rider, false);
    }
  };

  // RENDER SEPARATE STANDALONE ADMIN PANEL AT #/admin
  if (activeView === 'admin') {
    return (
      <AdminDashboard
        settings={settings}
        categories={categories}
        banners={banners}
        products={products}
        orders={orders}
        riders={riders}
        isCloudAdmin={isCloudAdmin}
        onBackToStore={() => navigate('store')}
        onSignInAdmin={handleGoogleSignIn}
        onSeedCloud={handleSeedCloud}
        onSaveSettings={handleSaveSettings}
        onSaveProduct={handleSaveProduct}
        onDeleteProduct={handleDeleteProduct}
        onSaveCategory={handleSaveCategory}
        onDeleteCategory={handleDeleteCategory}
        onSaveBanner={handleSaveBanner}
        onDeleteBanner={handleDeleteBanner}
        onUpdateOrderStatus={handleUpdateOrderStatus}
        onAssignRider={handleAssignRider}
        onSaveRider={handleSaveRider}
        onDeleteRider={handleDeleteRider}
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
                    ? `Express ${settings.expressDeliveryMinutes}-min delivery active`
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
                    {filteredProducts.length} items available at Durga Mandap Road, Sariya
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
              href="#/admin"
              onClick={(e) => {
                e.preventDefault();
                navigate('admin');
              }}
              className="inline-flex items-center gap-1 text-[#EA580C] hover:underline"
            >
              <Lock className="w-3.5 h-3.5" />
              Admin Portal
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
        settings={settings}
        selectedLocation={selectedLocation}
        savedAddresses={addresses}
        onSelectLocation={setSelectedLocation}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        settings={settings}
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
