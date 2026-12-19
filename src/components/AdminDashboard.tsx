import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bike,
  Check,
  Cloud,
  Image as ImageIcon,
  LayoutDashboard,
  MapPin,
  Menu,
  Package,
  Pencil,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Tags,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BRAND_LOGO_URL, HERO_BANNER_IMAGES } from '../data/seedData';
import type {
  Banner,
  Category,
  Order,
  OrderStatus,
  Product,
  Rider,
  RiderStatus,
  StoreSettings,
} from '../types';
import { formatINR } from '../lib/geo';
import { sanitizeId } from '../lib/storage';
import { ProductVisual } from './ProductArtwork';

interface AdminDashboardProps {
  settings: StoreSettings;
  categories: Category[];
  banners: Banner[];
  products: Product[];
  orders: Order[];
  riders: Rider[];
  isCloudAdmin: boolean;
  onBackToStore: () => void;
  onSignInAdmin: () => Promise<void>;
  onSeedCloud: () => Promise<void>;
  onSaveSettings: (settings: StoreSettings) => Promise<void>;
  onSaveProduct: (product: Product, isNew: boolean) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onSaveCategory: (category: Category) => Promise<void>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onSaveBanner: (banner: Banner) => Promise<void>;
  onDeleteBanner: (bannerId: string) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onAssignRider: (orderId: string, riderId: string) => Promise<void>;
  onSaveRider: (rider: Rider, isNew: boolean) => Promise<void>;
  onDeleteRider: (riderId: string) => Promise<void>;
}

type AdminTab = 'overview' | 'orders' | 'riders' | 'products' | 'categories' | 'banners' | 'delivery';

const ORDER_STATUSES: OrderStatus[] = [
  'Order Placed',
  'Packed',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const RIDER_STATUSES: RiderStatus[] = ['Available', 'On Delivery', 'Offline'];

const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders & Dispatch', icon: ShoppingBag },
  { id: 'riders', label: 'Riders', icon: Bike },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'banners', label: 'Hero Banners', icon: ImageIcon },
  { id: 'delivery', label: 'Delivery Radius', icon: MapPin },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  settings,
  categories,
  banners,
  products,
  orders,
  riders,
  isCloudAdmin,
  onBackToStore,
  onSignInAdmin,
  onSeedCloud,
  onSaveSettings,
  onSaveProduct,
  onDeleteProduct,
  onSaveCategory,
  onDeleteCategory,
  onSaveBanner,
  onDeleteBanner,
  onUpdateOrderStatus,
  onAssignRider,
  onSaveRider,
  onDeleteRider,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [productSearch, setProductSearch] = useState('');

  // Product Form State
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pImageUrl, setPImageUrl] = useState('');
  const [pPack, setPPack] = useState('1 pc');
  const [pMrp, setPMrp] = useState('499');
  const [pPrice, setPPrice] = useState('349');
  const [pStock, setPStock] = useState('20');
  const [pCats, setPCats] = useState<string[]>(['toys']);
  const [pFeatured, setPFeatured] = useState(false);

  // Rider Form State
  const [editingRiderId, setEditingRiderId] = useState<string | null>(null);
  const [rName, setRName] = useState('');
  const [rPhone, setRPhone] = useState('');
  const [rVehicle, setRVehicle] = useState('');
  const [rZone, setRZone] = useState('');
  const [rStatus, setRStatus] = useState<RiderStatus>('Available');

  // Category Form State
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [cName, setCName] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cIcon, setCIcon] = useState('Gift');

  // Banner Form State
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [bTitle, setBTitle] = useState('');
  const [bSubtitle, setBSubtitle] = useState('');
  const [bCtaText, setBCtaText] = useState('Shop Now');
  const [bCtaCat, setBCtaCat] = useState('all');
  const [bImageUrl, setBImageUrl] = useState(HERO_BANNER_IMAGES.toys);

  // Delivery Settings Form
  const [storeForm, setStoreForm] = useState<StoreSettings>(settings);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3500);
  };

  // KPIs
  const stats = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled');
    const unassigned = activeOrders.filter((o) => !o.riderId && !o.riderName);
    const revenue = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.grandTotal, 0);
    const availableRiders = riders.filter((r) => r.status === 'Available' && r.active).length;
    const lowStock = products.filter((p) => p.stock <= 10).length;
    return { activeOrders, unassigned, revenue, availableRiders, lowStock };
  }, [orders, riders, products]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return orders;
    if (orderFilter === 'unassigned') {
      return orders.filter(
        (o) => !o.riderId && !o.riderName && o.status !== 'Delivered' && o.status !== 'Cancelled'
      );
    }
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  const filteredAdminProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categories.some((c) => c.toLowerCase().includes(q))
    );
  }, [products, productSearch]);

  const activeOrderCountForRider = (rider: Rider) =>
    orders.filter(
      (o) =>
        (o.riderId === rider.id || o.riderName === rider.name) &&
        o.status !== 'Delivered' &&
        o.status !== 'Cancelled'
    ).length;

  const handleImageFileUpload = (file: File | undefined, target: 'product' | 'banner') => {
    if (!file) return;
    if (file.size > 400_000) {
      flash('Use an image under 400 KB or paste an image URL.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (target === 'product') setPImageUrl(reader.result);
        else setBImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const resetProductForm = () => {
    setEditingProdId(null);
    setPName('');
    setPDesc('');
    setPImageUrl('');
    setPPack('1 pc');
    setPMrp('499');
    setPPrice('349');
    setPStock('20');
    setPCats(['toys']);
    setPFeatured(false);
  };

  const startEditProduct = (p: Product) => {
    setEditingProdId(p.id);
    setPName(p.name);
    setPDesc(p.description);
    setPImageUrl(p.imageUrl ?? '');
    setPPack(p.packSize);
    setPMrp(String(p.mrp));
    setPPrice(String(p.price));
    setPStock(String(p.stock));
    setPCats(p.categories.length ? p.categories : ['others']);
    setPFeatured(p.featured);
  };

  const toggleProductCat = (slug: string) => {
    setPCats((prev) => {
      if (prev.includes(slug)) {
        return prev.length > 1 ? prev.filter((s) => s !== slug) : prev;
      }
      return prev.length < 10 ? [...prev, slug] : prev;
    });
  };

  const submitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    const id = editingProdId ?? `prod-${sanitizeId(pName, 'item')}-${Date.now().toString(36).slice(-4)}`;
    const product: Product = {
      id,
      name: pName.trim(),
      description: pDesc.trim() || `${pName.trim()} available at ${settings.storeName}.`,
      imageUrl: pImageUrl.trim() && pImageUrl.trim().length <= 600 ? pImageUrl.trim() : undefined,
      artworkKey: !pImageUrl.trim() ? 'wrap' : undefined,
      packSize: pPack.trim() || '1 pc',
      mrp: Math.max(0, Number(pMrp) || 0),
      price: Math.max(0, Number(pPrice) || 0),
      stock: Math.max(0, Math.round(Number(pStock) || 0)),
      categories: pCats.length ? pCats : ['others'],
      featured: pFeatured,
    };
    await onSaveProduct(product, !editingProdId);
    flash(editingProdId ? 'Product updated.' : 'Product added to store.');
    resetProductForm();
  };

  const resetRiderForm = () => {
    setEditingRiderId(null);
    setRName('');
    setRPhone('');
    setRVehicle('');
    setRZone('');
    setRStatus('Available');
  };

  const submitRider = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = rPhone.replace(/\D/g, '');
    if (rName.trim().length < 2 || digits.length < 10) {
      flash('Enter a valid rider name and 10-digit phone number.');
      return;
    }
    const id = editingRiderId ?? `rider-${sanitizeId(rName, 'r')}-${Date.now().toString(36).slice(-3)}`;
    await onSaveRider(
      {
        id,
        name: rName.trim(),
        phone: digits.slice(0, 10),
        vehicle: rVehicle.trim() || 'Delivery Bike',
        zone: rZone.trim() || 'Sariya, Giridih',
        status: rStatus,
        active: true,
      },
      !editingRiderId
    );
    flash(editingRiderId ? 'Rider updated.' : 'Rider added to fleet.');
    resetRiderForm();
  };

  const submitCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    const slug = sanitizeId(cName, 'cat');
    const id = editingCatId ?? slug;
    await onSaveCategory({
      id,
      name: cName.trim(),
      slug: editingCatId ? categories.find((c) => c.id === editingCatId)?.slug ?? slug : slug,
      description: cDesc.trim(),
      iconName: cIcon,
      sortOrder: editingCatId
        ? categories.find((c) => c.id === editingCatId)?.sortOrder ?? categories.length + 1
        : categories.length + 1,
      active: true,
    });
    flash(editingCatId ? 'Category updated.' : 'Category created.');
    setEditingCatId(null);
    setCName('');
    setCDesc('');
    setCIcon('Gift');
  };

  const submitBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim()) return;
    const id = editingBannerId ?? `banner-${sanitizeId(bTitle, 'slide')}-${Date.now().toString(36).slice(-3)}`;
    await onSaveBanner({
      id,
      title: bTitle.trim(),
      subtitle: bSubtitle.trim(),
      ctaText: bCtaText.trim() || 'Shop Now',
      ctaCategory: bCtaCat || 'all',
      imageUrl: bImageUrl.trim() || HERO_BANNER_IMAGES.toys,
      sortOrder: editingBannerId
        ? banners.find((b) => b.id === editingBannerId)?.sortOrder ?? banners.length + 1
        : banners.length + 1,
      active: true,
    });
    flash(editingBannerId ? 'Banner updated.' : 'Banner added.');
    setEditingBannerId(null);
    setBTitle('');
    setBSubtitle('');
    setBCtaText('Shop Now');
    setBCtaCat('all');
    setBImageUrl(HERO_BANNER_IMAGES.toys);
  };

  const submitSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSettings(storeForm);
    flash('Store location and delivery radius updated.');
  };

  const handleSeed = async () => {
    setSyncing(true);
    try {
      await onSeedCloud();
      flash('Catalog synced to Firestore.');
    } finally {
      setSyncing(false);
    }
  };

  const currentTabTitle = NAV_ITEMS.find((n) => n.id === tab)?.label ?? 'Dashboard';

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0B2A6B] text-white">
      <div className="p-5 border-b border-white/10">
        <div className="bg-white rounded-xl px-3 py-2 flex items-center justify-center shadow-sm">
          <img
            src={BRAND_LOGO_URL}
            alt="Balinki Stationery and Gift Shop"
            className="h-10 w-auto object-contain"
          />
        </div>
        <p className="text-[11px] font-semibold text-amber-300 mt-3 tracking-wide text-center">
          Store Admin &amp; Dispatch Panel
        </p>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Admin navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#F97316] text-white shadow-sm'
                  : 'text-blue-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.id === 'orders' && stats.activeOrders.length > 0 && (
                <span
                  className={`font-mono tabular-nums text-[11px] font-bold px-1.5 py-0.5 rounded ${
                    active ? 'bg-white/25 text-white' : 'bg-[#F97316] text-white'
                  }`}
                >
                  {stats.activeOrders.length}
                </span>
              )}
              {item.id === 'riders' && (
                <span className="font-mono tabular-nums text-[11px] opacity-75">
                  {riders.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2.5">
        {isCloudAdmin ? (
          <button
            type="button"
            onClick={handleSeed}
            disabled={syncing}
            className="w-full h-9 rounded-lg bg-white/15 text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-white/25 disabled:opacity-60 transition-colors"
          >
            <Cloud className="w-3.5 h-3.5" />
            {syncing ? 'Syncing...' : 'Sync Catalog to Cloud'}
          </button>
        ) : (
          <button
            type="button"
            onClick={onSignInAdmin}
            className="w-full h-9 rounded-lg bg-white/15 text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-white/25 transition-colors"
          >
            <Cloud className="w-3.5 h-3.5" />
            Owner Cloud Login
          </button>
        )}

        <button
          type="button"
          onClick={onBackToStore}
          className="w-full h-9 rounded-lg bg-white text-[#0B2A6B] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-orange-50 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Open Customer Store
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F6FA] text-[#0B1C3D]">
      {/* Desktop Fixed Navy Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-zinc-950/50">
          <div className="w-64 h-full shadow-2xl">{SidebarContent}</div>
          <button
            type="button"
            className="flex-1"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
          />
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Clean Admin Top Bar */}
        <header className="sticky top-0 z-20 bg-white border-b border-zinc-200 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#0B2A6B] hover:bg-zinc-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold text-[#0B2A6B] truncate">
                {currentTabTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {notice && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                <Check className="w-3.5 h-3.5" />
                {notice}
              </span>
            )}
            <span className="text-xs text-zinc-500 hidden md:inline">
              {isCloudAdmin ? 'Cloud Sync Active' : 'Local Store Mode'}
            </span>
            <button
              type="button"
              onClick={onBackToStore}
              className="lg:hidden inline-flex items-center gap-1 text-xs font-bold text-[#F97316]"
            >
              Store
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {notice && (
            <div className="sm:hidden rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              {notice}
            </div>
          )}

          {/* OVERVIEW TAB */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-zinc-200 p-5">
                  <p className="text-xs font-medium text-zinc-500">Total Revenue</p>
                  <p className="font-mono tabular-nums text-2xl font-bold text-[#0B2A6B] mt-1">
                    {formatINR(stats.revenue)}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-zinc-200 p-5">
                  <p className="text-xs font-medium text-zinc-500">Active Orders</p>
                  <p className="font-mono tabular-nums text-2xl font-bold text-[#F97316] mt-1">
                    {stats.activeOrders.length}
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                    {stats.unassigned.length} waiting for rider
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-zinc-200 p-5">
                  <p className="text-xs font-medium text-zinc-500">Available Riders</p>
                  <p className="font-mono tabular-nums text-2xl font-bold text-[#0B2A6B] mt-1">
                    {stats.availableRiders} / {riders.length}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-zinc-200 p-5">
                  <p className="text-xs font-medium text-zinc-500">Catalog Products</p>
                  <p className="font-mono tabular-nums text-2xl font-bold text-[#0B2A6B] mt-1">
                    {products.length}
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                    {stats.lowStock} low stock
                  </p>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => setTab('products')}
                  className="bg-white rounded-2xl border border-zinc-200 p-5 text-left hover:border-[#F97316] transition-colors flex items-center justify-between"
                >
                  <div>
                    <p className="font-display text-base font-bold text-[#0B2A6B]">Add New Product</p>
                    <p className="text-xs text-zinc-500 mt-0.5">Add gifts, toys, stationery &amp; tags</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center shrink-0">
                    <Plus className="w-5 h-5" />
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="bg-white rounded-2xl border border-zinc-200 p-5 text-left hover:border-[#F97316] transition-colors flex items-center justify-between"
                >
                  <div>
                    <p className="font-display text-base font-bold text-[#0B2A6B]">Dispatch Orders</p>
                    <p className="text-xs text-zinc-500 mt-0.5">Update status &amp; assign riders</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0B2A6B] flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('riders')}
                  className="bg-white rounded-2xl border border-zinc-200 p-5 text-left hover:border-[#F97316] transition-colors flex items-center justify-between"
                >
                  <div>
                    <p className="font-display text-base font-bold text-[#0B2A6B]">Manage Riders</p>
                    <p className="text-xs text-zinc-500 mt-0.5">Add delivery staff &amp; availability</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center shrink-0">
                    <Bike className="w-5 h-5" />
                  </div>
                </button>
              </div>

              {/* Recent Orders Snapshot */}
              <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#0B2A6B]">
                    Recent Orders &amp; Rider Assignment
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs font-bold text-[#F97316] hover:underline"
                  >
                    View all
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="text-sm text-zinc-500 text-center py-10">
                    No customer orders yet. Orders placed from the storefront appear here for instant rider assignment.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-100 text-zinc-500">
                          <th className="py-3 px-6">Order</th>
                          <th className="py-3 px-4">Customer</th>
                          <th className="py-3 px-4">Assign Rider</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-6 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {orders.slice(0, 6).map((order) => (
                          <tr key={order.id} className="hover:bg-zinc-50/70">
                            <td className="py-3.5 px-6 font-mono font-bold text-[#0B2A6B] whitespace-nowrap">
                              {order.orderNumber}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-zinc-900">{order.customerName}</p>
                              <p className="text-[11px] text-zinc-500 font-mono">{order.customerPhone}</p>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <select
                                value={order.riderId ?? riders.find((r) => r.name === order.riderName)?.id ?? ''}
                                onChange={(e) => {
                                  onAssignRider(order.id, e.target.value);
                                  flash(`Rider updated for ${order.orderNumber}`);
                                }}
                                className="h-8 px-2 rounded-lg border border-zinc-300 bg-white text-xs font-medium text-[#0B2A6B] focus:outline-none focus:border-[#F97316]"
                              >
                                <option value="">Unassigned</option>
                                {riders.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {r.name} ({r.status})
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <select
                                value={order.status}
                                onChange={(e) => {
                                  onUpdateOrderStatus(order.id, e.target.value as OrderStatus);
                                  flash(`Marked ${order.orderNumber} as ${e.target.value}`);
                                }}
                                className="h-8 px-2 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-zinc-800 focus:outline-none focus:border-[#F97316]"
                              >
                                {ORDER_STATUSES.map((s) => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3.5 px-6 text-right font-mono tabular-nums font-bold text-[#0B2A6B] whitespace-nowrap">
                              {formatINR(order.grandTotal)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ORDERS & DISPATCH TAB */}
          {tab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {['all', 'unassigned', ...ORDER_STATUSES].map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setOrderFilter(filter)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                      orderFilter === filter
                        ? 'bg-[#0B2A6B] border-[#0B2A6B] text-white'
                        : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    {filter === 'all' ? 'All Orders' : filter === 'unassigned' ? 'Needs Rider' : filter}
                  </button>
                ))}
              </div>

              <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
                {filteredOrders.length === 0 ? (
                  <p className="text-sm text-zinc-500 text-center py-14">
                    No orders match this filter right now.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-100 text-zinc-500">
                          <th className="py-3.5 px-5">Order / Items</th>
                          <th className="py-3.5 px-4">Customer &amp; Address</th>
                          <th className="py-3.5 px-4 text-right">Total</th>
                          <th className="py-3.5 px-4">Assign Rider</th>
                          <th className="py-3.5 px-5">Order Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {filteredOrders.map((order) => {
                          const assignedId =
                            order.riderId ?? riders.find((r) => r.name === order.riderName)?.id ?? '';
                          return (
                            <tr key={order.id} className="hover:bg-zinc-50/70 align-top">
                              <td className="py-4 px-5">
                                <p className="font-mono font-bold text-[#0B2A6B]">{order.orderNumber}</p>
                                <p className="text-[11px] text-zinc-500 mt-0.5 max-w-[190px] truncate">
                                  {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                                </p>
                                <p className="text-[11px] font-medium text-[#EA580C] mt-1">
                                  {order.deliveryMode === 'express' ? 'Express 10-min' : 'Standard'} · {order.distanceKm.toFixed(1)} km
                                </p>
                              </td>
                              <td className="py-4 px-4 max-w-[260px]">
                                <p className="font-semibold text-zinc-900">{order.customerName}</p>
                                <p className="text-[11px] text-zinc-500 font-mono">{order.customerPhone}</p>
                                <p className="text-[11px] text-zinc-600 mt-0.5 line-clamp-2">
                                  {order.deliveryAddress}, {order.pinCode}
                                </p>
                              </td>
                              <td className="py-4 px-4 text-right whitespace-nowrap">
                                <p className="font-mono tabular-nums font-bold text-[#0B2A6B]">
                                  {formatINR(order.grandTotal)}
                                </p>
                                <p className="text-[11px] text-zinc-500">{order.paymentMethod}</p>
                              </td>
                              <td className="py-4 px-4 whitespace-nowrap">
                                <select
                                  value={assignedId}
                                  onChange={(e) => {
                                    onAssignRider(order.id, e.target.value);
                                    const picked = riders.find((r) => r.id === e.target.value);
                                    flash(
                                      picked
                                        ? `Assigned ${picked.name} to ${order.orderNumber}.`
                                        : `Cleared rider for ${order.orderNumber}.`
                                    );
                                  }}
                                  className="h-9 px-2.5 rounded-lg border border-orange-300 bg-orange-50/40 text-xs font-semibold text-[#0B2A6B] focus:outline-none focus:border-[#F97316]"
                                >
                                  <option value="">-- Assign Rider --</option>
                                  {riders.map((r) => (
                                    <option key={r.id} value={r.id}>
                                      {r.name} · {r.status}
                                    </option>
                                  ))}
                                </select>
                                {order.riderPhone && (
                                  <p className="text-[11px] text-zinc-500 font-mono mt-1">
                                    {order.riderPhone}
                                  </p>
                                )}
                              </td>
                              <td className="py-4 px-5 whitespace-nowrap">
                                <select
                                  value={order.status}
                                  onChange={(e) => {
                                    onUpdateOrderStatus(order.id, e.target.value as OrderStatus);
                                    flash(`${order.orderNumber} marked ${e.target.value}.`);
                                  }}
                                  className="h-9 px-2.5 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-zinc-800 focus:outline-none focus:border-[#F97316]"
                                >
                                  {ORDER_STATUSES.map((s) => (
                                    <option key={s} value={s}>{s}</option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* RIDERS TAB */}
          {tab === 'riders' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <form
                onSubmit={submitRider}
                className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#0B2A6B]">
                    {editingRiderId ? 'Edit Rider' : 'Add Delivery Rider'}
                  </h2>
                  {editingRiderId && (
                    <button
                      type="button"
                      onClick={resetRiderForm}
                      className="text-xs text-zinc-500 hover:text-zinc-900"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Rider Name</label>
                  <input
                    type="text"
                    required
                    value={rName}
                    onChange={(e) => setRName(e.target.value)}
                    placeholder="e.g., Suresh Yadav"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={rPhone}
                    onChange={(e) => setRPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit mobile number"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Vehicle / Plate</label>
                  <input
                    type="text"
                    value={rVehicle}
                    onChange={(e) => setRVehicle(e.target.value)}
                    placeholder="e.g., EV Scooty · JH-11-AB-1022"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Assigned Zone</label>
                  <input
                    type="text"
                    value={rZone}
                    onChange={(e) => setRZone(e.target.value)}
                    placeholder="e.g., Sariya Bazar & Durga Mandap Rd"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Availability</label>
                  <select
                    value={rStatus}
                    onChange={(e) => setRStatus(e.target.value as RiderStatus)}
                    className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs bg-white focus:outline-none focus:border-[#F97316]"
                  >
                    {RIDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#F97316] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#EA580C]"
                >
                  <Plus className="w-4 h-4" />
                  {editingRiderId ? 'Update Rider' : 'Add Rider'}
                </button>
              </form>

              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {riders.map((rider) => {
                  const activeDeliveries = activeOrderCountForRider(rider);
                  return (
                    <div
                      key={rider.id}
                      className="bg-white rounded-2xl border border-zinc-200 p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center shrink-0">
                            <Bike className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-[#0B2A6B] truncate">{rider.name}</h3>
                            <p className="text-xs text-zinc-500 flex items-center gap-1 font-mono mt-0.5">
                              <Phone className="w-3 h-3" />
                              {rider.phone}
                            </p>
                            <p className="text-xs text-zinc-600 mt-1 truncate">{rider.vehicle}</p>
                            {rider.zone && (
                              <p className="text-[11px] text-zinc-400 truncate mt-0.5">{rider.zone}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRiderId(rider.id);
                              setRName(rider.name);
                              setRPhone(rider.phone);
                              setRVehicle(rider.vehicle);
                              setRZone(rider.zone ?? '');
                              setRStatus(rider.status);
                            }}
                            className="p-1.5 text-zinc-400 hover:text-[#0B2A6B]"
                            aria-label={`Edit ${rider.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteRider(rider.id);
                              flash('Rider removed.');
                            }}
                            className="p-1.5 text-zinc-400 hover:text-red-600"
                            aria-label={`Delete ${rider.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-zinc-600 tabular-nums">
                          {activeDeliveries} active order{activeDeliveries === 1 ? '' : 's'}
                        </span>
                        <select
                          value={rider.status}
                          onChange={(e) => {
                            onSaveRider({ ...rider, status: e.target.value as RiderStatus }, false);
                            flash(`${rider.name} is now ${e.target.value}.`);
                          }}
                          className={`h-8 px-2.5 rounded-lg border text-xs font-semibold focus:outline-none ${
                            rider.status === 'Available'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : rider.status === 'On Delivery'
                              ? 'border-orange-200 bg-orange-50 text-[#C2410C]'
                              : 'border-zinc-200 bg-zinc-50 text-zinc-600'
                          }`}
                        >
                          {RIDER_STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* PRODUCTS TAB */}
          {tab === 'products' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <form
                onSubmit={submitProduct}
                className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4 lg:sticky lg:top-24"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#0B2A6B]">
                    {editingProdId ? 'Edit Product' : 'Add Product'}
                  </h2>
                  {editingProdId && (
                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="text-xs text-zinc-500 hover:text-zinc-900"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Product Name</label>
                  <input
                    type="text"
                    required
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    placeholder="e.g., Musical Dancing Robot Toy"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    placeholder="Key specs, age range, gift suitability"
                    className="w-full p-2.5 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316] resize-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Image URL or Upload
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={pImageUrl}
                      onChange={(e) => setPImageUrl(e.target.value)}
                      placeholder="/src/assets/images/... or URL"
                      className="flex-1 h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                    />
                    <label className="h-9 px-3 rounded-lg border border-zinc-300 bg-zinc-50 flex items-center text-xs font-medium text-zinc-700 cursor-pointer hover:bg-zinc-100 shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageFileUpload(e.target.files?.[0], 'product')}
                      />
                    </label>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Pack / Weight</label>
                    <input
                      type="text"
                      value={pPack}
                      onChange={(e) => setPPack(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Stock Qty</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={pStock}
                      onChange={(e) => setPStock(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">MRP (₹)</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={pMrp}
                      onChange={(e) => setPMrp(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Selling Price (₹)</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={pPrice}
                      onChange={(e) => setPPrice(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Categories (Multi-Select)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((c) => {
                      const selected = pCats.includes(c.slug);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleProductCat(c.slug)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                            selected
                              ? 'bg-[#0B2A6B] border-[#0B2A6B] text-white'
                              : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                          }`}
                        >
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pFeatured}
                    onChange={(e) => setPFeatured(e.target.checked)}
                    className="rounded border-zinc-300 text-[#F97316] focus:ring-[#F97316]"
                  />
                  Feature on storefront home
                </label>
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#F97316] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#EA580C]"
                >
                  <Plus className="w-4 h-4" />
                  {editingProdId ? 'Update Product' : 'Add Product'}
                </button>
              </form>

              <div className="lg:col-span-2 bg-white rounded-2xl border border-zinc-200 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-zinc-100 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-bold text-[#0B2A6B]">
                    Inventory ({filteredAdminProducts.length})
                  </h2>
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Filter products..."
                      className="w-full h-8 pl-8 pr-7 rounded-lg bg-zinc-100 text-xs focus:outline-none focus:ring-1 focus:ring-[#F97316]"
                    />
                    {productSearch && (
                      <button
                        type="button"
                        onClick={() => setProductSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-100 text-zinc-500">
                        <th className="py-3 px-5">Product</th>
                        <th className="py-3 px-3">Categories</th>
                        <th className="py-3 px-3 text-right">Price</th>
                        <th className="py-3 px-3 text-right">Stock</th>
                        <th className="py-3 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {filteredAdminProducts.map((prod) => (
                        <tr key={prod.id} className="hover:bg-zinc-50/70">
                          <td className="py-3 px-5">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-9 rounded-md overflow-hidden bg-zinc-100 shrink-0">
                                <ProductVisual
                                  imageUrl={prod.imageUrl}
                                  artworkKey={prod.artworkKey}
                                  name={prod.name}
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-[#0B2A6B] truncate max-w-[190px]">
                                  {prod.name}
                                </p>
                                <p className="text-[11px] text-zinc-500">{prod.packSize}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-zinc-600 max-w-[150px] truncate">
                            {prod.categories.join(', ')}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                            <span className="font-bold text-[#0B2A6B]">{formatINR(prod.price)}</span>
                            <span className="block text-[10px] text-zinc-400 line-through">
                              {formatINR(prod.mrp)}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-zinc-700">
                            {prod.stock}
                          </td>
                          <td className="py-3 px-5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => startEditProduct(prod)}
                              className="p-1.5 text-zinc-500 hover:text-[#0B2A6B]"
                              aria-label={`Edit ${prod.name}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProduct(prod.id);
                                flash('Product removed.');
                              }}
                              className="p-1.5 text-zinc-400 hover:text-red-600 ml-1"
                              aria-label={`Delete ${prod.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORIES TAB */}
          {tab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <form onSubmit={submitCategory} className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
                <h2 className="font-display text-base font-bold text-[#0B2A6B]">
                  {editingCatId ? 'Edit Category' : 'Add Category'}
                </h2>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Category Name</label>
                  <input
                    type="text"
                    required
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder="e.g., Return Gifts"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Description</label>
                  <input
                    type="text"
                    value={cDesc}
                    onChange={(e) => setCDesc(e.target.value)}
                    placeholder="Short category summary"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Icon</label>
                  <select
                    value={cIcon}
                    onChange={(e) => setCIcon(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs bg-white focus:outline-none focus:border-[#F97316]"
                  >
                    {['Gift', 'PencilRuler', 'Car', 'PartyPopper', 'Heart', 'Puzzle', 'Boxes', 'LayoutGrid', 'Sparkles', 'Tag'].map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#F97316] text-white text-xs font-bold hover:bg-[#EA580C]"
                >
                  {editingCatId ? 'Update Category' : 'Create Category'}
                </button>
              </form>

              <div className="lg:col-span-2 bg-white rounded-2xl border border-zinc-200 divide-y divide-zinc-100">
                {categories.map((cat) => (
                  <div key={cat.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B2A6B]">{cat.name}</p>
                      <p className="text-xs text-zinc-500 truncate">
                        slug: <span className="font-mono">{cat.slug}</span> · {cat.description || 'Store category'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setCName(cat.name);
                          setCDesc(cat.description ?? '');
                          setCIcon(cat.iconName);
                        }}
                        className="p-2 text-zinc-500 hover:text-[#0B2A6B]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteCategory(cat.id);
                          flash('Category deleted.');
                        }}
                        className="p-2 text-zinc-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* BANNERS TAB */}
          {tab === 'banners' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <form onSubmit={submitBanner} className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4">
                <h2 className="font-display text-base font-bold text-[#0B2A6B]">
                  {editingBannerId ? 'Edit 16:9 Banner' : 'Add 16:9 Banner'}
                </h2>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Headline</label>
                  <input
                    type="text"
                    required
                    value={bTitle}
                    onChange={(e) => setBTitle(e.target.value)}
                    placeholder="e.g., Festive Gifts in 10 Mins"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Subtitle</label>
                  <textarea
                    rows={2}
                    value={bSubtitle}
                    onChange={(e) => setBSubtitle(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316] resize-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Button Label</label>
                    <input
                      type="text"
                      value={bCtaText}
                      onChange={(e) => setBCtaText(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Target Category</label>
                    <select
                      value={bCtaCat}
                      onChange={(e) => setBCtaCat(e.target.value)}
                      className="w-full h-9 px-2 rounded-lg border border-zinc-300 text-xs bg-white focus:outline-none focus:border-[#F97316]"
                    >
                      <option value="all">All Products</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.slug}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Banner Image URL</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={bImageUrl}
                      onChange={(e) => setBImageUrl(e.target.value)}
                      className="flex-1 h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                    />
                    <label className="h-9 px-3 rounded-lg border border-zinc-300 bg-zinc-50 flex items-center text-xs font-medium text-zinc-700 cursor-pointer hover:bg-zinc-100 shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageFileUpload(e.target.files?.[0], 'banner')}
                      />
                    </label>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#F97316] text-white text-xs font-bold hover:bg-[#EA580C]"
                >
                  {editingBannerId ? 'Update Slide' : 'Add Slide'}
                </button>
              </form>

              <div className="lg:col-span-2 grid grid-cols-1 gap-4">
                {banners.map((b) => (
                  <div key={b.id} className="bg-white rounded-2xl border border-zinc-200 overflow-hidden flex flex-col sm:flex-row">
                    <div className="sm:w-56 aspect-[16/9] bg-zinc-100 shrink-0">
                      <img src={b.imageUrl} alt={b.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-[#0B2A6B]">{b.title}</h3>
                        <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{b.subtitle}</p>
                      </div>
                      <div className="flex items-center justify-between pt-3">
                        <span className="text-[11px] font-medium text-zinc-500">
                          CTA: {b.ctaText} → {b.ctaCategory}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBannerId(b.id);
                              setBTitle(b.title);
                              setBSubtitle(b.subtitle);
                              setBCtaText(b.ctaText);
                              setBCtaCat(b.ctaCategory);
                              setBImageUrl(b.imageUrl);
                            }}
                            className="p-1.5 text-zinc-500 hover:text-[#0B2A6B]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteBanner(b.id);
                              flash('Banner deleted.');
                            }}
                            className="p-1.5 text-zinc-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DELIVERY RADIUS TAB */}
          {tab === 'delivery' && (
            <form
              onSubmit={submitSettings}
              className="bg-white rounded-2xl border border-zinc-200 p-6 max-w-2xl space-y-5"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-[#0B2A6B]">
                  Geo-Fence &amp; Store Settings
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Customers inside the Express radius automatically receive Express 10-minute checkout.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Store Name</label>
                  <input
                    type="text"
                    value={storeForm.storeName}
                    onChange={(e) => setStoreForm({ ...storeForm, storeName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Store Phone</label>
                  <input
                    type="text"
                    value={storeForm.phone}
                    onChange={(e) => setStoreForm({ ...storeForm, phone: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm font-mono focus:outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Store Address</label>
                <input
                  type="text"
                  value={storeForm.address}
                  onChange={(e) => setStoreForm({ ...storeForm, address: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#F97316]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={storeForm.lat}
                    onChange={(e) => setStoreForm({ ...storeForm, lat: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm font-mono focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={storeForm.lng}
                    onChange={(e) => setStoreForm({ ...storeForm, lng: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm font-mono focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Express Radius (km)</label>
                  <input
                    type="number"
                    min={0.5}
                    max={50}
                    step={0.5}
                    value={storeForm.expressRadiusKm}
                    onChange={(e) => setStoreForm({ ...storeForm, expressRadiusKm: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-lg border border-[#F97316] bg-orange-50/40 text-sm font-mono font-bold text-[#0B2A6B] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Express ETA (min)</label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={storeForm.expressDeliveryMinutes}
                    onChange={(e) => setStoreForm({ ...storeForm, expressDeliveryMinutes: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm font-mono focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Express Fee (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={storeForm.expressFee}
                    onChange={(e) => setStoreForm({ ...storeForm, expressFee: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm font-mono focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Standard Fee (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={storeForm.standardFee}
                    onChange={(e) => setStoreForm({ ...storeForm, standardFee: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm font-mono focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Free Above (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={storeForm.freeDeliveryAbove}
                    onChange={(e) => setStoreForm({ ...storeForm, freeDeliveryAbove: Number(e.target.value) })}
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm font-mono focus:outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="h-10 px-6 rounded-xl bg-[#F97316] text-white text-sm font-bold hover:bg-[#EA580C] transition-colors"
              >
                Save Store Configuration
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
};
