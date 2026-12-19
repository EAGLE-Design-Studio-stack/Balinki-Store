import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bike,
  Check,
  Cloud,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Navigation,
  Package,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tags,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { BRAND_LOGO_URL, HERO_BANNER_IMAGES } from '../data/seedData';
import type {
  Banner,
  Category,
  CustomerRecord,
  Order,
  OrderStatus,
  Product,
  Rider,
  RiderApplication,
  RiderStatus,
  StoreSettings,
  VendorInventoryItem,
  VendorStore,
} from '../types';
import { formatINR } from '../lib/geo';
import { sanitizeId } from '../lib/storage';
import { BulkProductUpload } from './BulkProductUpload';
import { getRiderStageLabel, LiveRouteMap } from './LiveRouteMap';
import { ProductVisual } from './ProductArtwork';

interface AdminDashboardProps {
  settings: StoreSettings;
  categories: Category[];
  banners: Banner[];
  products: Product[];
  orders: Order[];
  customers: CustomerRecord[];
  riders: Rider[];
  riderApplications: RiderApplication[];
  vendors: VendorStore[];
  vendorInventory: VendorInventoryItem[];
  isCloudAdmin: boolean;
  isAdminAuthenticated: boolean;
  onAdminCredentialLogin: (id: string, pass: string) => boolean;
  onAdminLogout: () => void;
  onBackToStore: () => void;
  onOpenVendorPortal: () => void;
  onOpenRiderApp: () => void;
  onSignInAdmin: () => Promise<void>;
  onSeedCloud: () => Promise<void>;
  onSaveSettings: (settings: StoreSettings) => Promise<void>;
  onSaveProduct: (product: Product, isNew: boolean, syncToAllVendors?: boolean) => Promise<void>;
  onBulkImportProducts: (products: Product[], syncToAllVendors: boolean) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onSaveCategory: (category: Category) => Promise<void>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onSaveBanner: (banner: Banner) => Promise<void>;
  onDeleteBanner: (bannerId: string) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onAssignRider: (orderId: string, riderId: string) => Promise<void>;
  onSaveRider: (rider: Rider, isNew: boolean) => Promise<void>;
  onDeleteRider: (riderId: string) => Promise<void>;
  onApproveRiderApplication: (appId: string) => Promise<Rider | null>;
  onRejectRiderApplication: (appId: string) => Promise<void>;
  onSaveVendor: (vendor: VendorStore, isNew: boolean) => Promise<void>;
  onDeleteVendor: (vendorId: string) => Promise<void>;
  onSyncMasterToVendor: (vendorId: string) => Promise<void>;
}

type AdminTab =
  | 'overview'
  | 'fleet'
  | 'vendors'
  | 'orders'
  | 'customers'
  | 'riders'
  | 'products'
  | 'categories'
  | 'banners'
  | 'delivery';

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
  { id: 'fleet', label: 'Live Fleet Map', icon: Navigation },
  { id: 'vendors', label: 'Partner Shops', icon: Store },
  { id: 'orders', label: 'Orders & Dispatch', icon: ShoppingBag },
  { id: 'customers', label: 'Customers List', icon: Users },
  { id: 'riders', label: 'Delivery Partners', icon: Bike },
  { id: 'products', label: 'Master Catalog', icon: Package },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'banners', label: 'Hero Banners', icon: ImageIcon },
  { id: 'delivery', label: 'Global Delivery', icon: MapPin },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  settings,
  categories,
  banners,
  products,
  orders,
  customers,
  riders,
  riderApplications,
  vendors,
  vendorInventory,
  isCloudAdmin,
  isAdminAuthenticated,
  onAdminCredentialLogin,
  onAdminLogout,
  onBackToStore,
  onOpenVendorPortal,
  onOpenRiderApp,
  onSignInAdmin,
  onSeedCloud,
  onSaveSettings,
  onSaveProduct,
  onBulkImportProducts,
  onDeleteProduct,
  onSaveCategory,
  onDeleteCategory,
  onSaveBanner,
  onDeleteBanner,
  onUpdateOrderStatus,
  onAssignRider,
  onSaveRider,
  onDeleteRider,
  onApproveRiderApplication,
  onRejectRiderApplication,
  onSaveVendor,
  onDeleteVendor,
  onSyncMasterToVendor,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [vendorFilter, setVendorFilter] = useState<string>('all');
  const [productSearch, setProductSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [adminLoginId, setAdminLoginId] = useState('');
  const [adminLoginPass, setAdminLoginPass] = useState('');
  const [adminLoginError, setAdminLoginError] = useState('');

  // Vendor Form State
  const [editingVendorId, setEditingVendorId] = useState<string | null>(null);
  const [vName, setVName] = useState('');
  const [vOwner, setVOwner] = useState('');
  const [vEmail, setVEmail] = useState('');
  const [vPhone, setVPhone] = useState('');
  const [vPin, setVPin] = useState('4444');
  const [vAddress, setVAddress] = useState('');
  const [vCity, setVCity] = useState('Giridih, Jharkhand');
  const [vPinCode, setVPinCode] = useState('825320');
  const [vLat, setVLat] = useState('24.1656');
  const [vLng, setVLng] = useState('85.8555');
  const [vRadius, setVRadius] = useState('5');
  const [vEta, setVEta] = useState('10');
  const [vIsOpen, setVIsOpen] = useState(true);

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
  const [pSyncAllVendors, setPSyncAllVendors] = useState(true);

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
    return orders.filter((o) => {
      if (vendorFilter !== 'all' && (o.vendorId ?? 'vendor-main') !== vendorFilter) return false;
      if (orderFilter === 'all') return true;
      if (orderFilter === 'unassigned') {
        return !o.riderId && !o.riderName && o.status !== 'Delivered' && o.status !== 'Cancelled';
      }
      return o.status === orderFilter;
    });
  }, [orders, orderFilter, vendorFilter]);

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
    await onSaveProduct(product, !editingProdId, pSyncAllVendors);
    flash(
      editingProdId
        ? 'Master product updated.'
        : pSyncAllVendors
        ? 'Product added & synced to all vendor stores.'
        : 'Product added to master catalog.'
    );
    resetProductForm();
  };

  const resetVendorForm = () => {
    setEditingVendorId(null);
    setVName('');
    setVOwner('');
    setVEmail('');
    setVPhone('');
    setVPin('4444');
    setVAddress('');
    setVCity('Giridih, Jharkhand');
    setVPinCode('825320');
    setVLat('24.1656');
    setVLng('85.8555');
    setVRadius('5');
    setVEta('10');
    setVIsOpen(true);
  };

  const startEditVendor = (v: VendorStore) => {
    setEditingVendorId(v.id);
    setVName(v.name);
    setVOwner(v.ownerName);
    setVEmail(v.ownerEmail);
    setVPhone(v.phone);
    setVPin(v.accessPin);
    setVAddress(v.address);
    setVCity(v.city);
    setVPinCode(v.pinCode);
    setVLat(String(v.lat));
    setVLng(String(v.lng));
    setVRadius(String(v.expressRadiusKm));
    setVEta(String(v.expressDeliveryMinutes));
    setVIsOpen(v.isOpen);
  };

  const submitVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim() || !vOwner.trim()) return;
    const isNew = !editingVendorId;
    const id = editingVendorId ?? `vendor-${sanitizeId(vName, 'store')}-${Date.now().toString(36).slice(-3)}`;
    const existing = vendors.find((v) => v.id === editingVendorId);
    await onSaveVendor(
      {
        id,
        name: vName.trim(),
        ownerName: vOwner.trim(),
        ownerEmail: vEmail.trim() || `${sanitizeId(vOwner, 'vendor')}@balinki.in`,
        phone: vPhone.replace(/\D/g, '').slice(0, 10) || '9876543210',
        accessPin: vPin.trim() || '1234',
        address: vAddress.trim() || 'Sariya, Giridih',
        city: vCity.trim() || 'Giridih, Jharkhand',
        pinCode: vPinCode.replace(/\D/g, '').slice(0, 6) || '825320',
        lat: Number(vLat) || 24.1656,
        lng: Number(vLng) || 85.8555,
        expressRadiusKm: Math.min(50, Math.max(0.5, Number(vRadius) || 5)),
        expressDeliveryMinutes: Math.min(120, Math.max(5, Math.round(Number(vEta) || 10))),
        isOpen: vIsOpen,
        active: existing?.active ?? true,
        accentColor: existing?.accentColor ?? '#F97316',
        updatedAt: new Date().toISOString(),
      },
      isNew
    );
    flash(isNew ? 'Vendor store created with full catalog.' : 'Vendor store updated.');
    resetVendorForm();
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
  const pendingRiderApps = riderApplications.filter((a) => a.status === 'Pending');

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        (c.address ?? '').toLowerCase().includes(q)
    );
  }, [customers, customerSearch]);

  if (!isAdminAuthenticated && !isCloudAdmin) {
    return (
      <div className="min-h-screen bg-[#0B2A6B] flex items-center justify-center p-4 sm:p-8 text-[#0B1C3D]">
        <div className="w-full max-w-md bg-white rounded-3xl p-7 sm:p-9 space-y-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <img
              src={BRAND_LOGO_URL}
              alt="Balinki Stationery and Gift Shop"
              className="h-11 w-auto object-contain"
            />
            <span className="text-[11px] font-bold text-[#F97316] uppercase tracking-wider inline-flex items-center gap-1">
              <Lock className="w-3.5 h-3.5" /> Admin
            </span>
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0B2A6B]">
              Main Admin Dispatch Login
            </h1>
            <p className="text-xs text-zinc-500 mt-1">
              Sign in with your Main Admin ID &amp; Password to manage shops, customers, riders, orders &amp; bulk products.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAdminLoginError('');
              const ok = onAdminCredentialLogin(adminLoginId.trim(), adminLoginPass);
              if (!ok) {
                setAdminLoginError('Invalid Admin ID or Password. Please try again.');
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Admin ID / Mobile Number
              </label>
              <input
                type="text"
                required
                value={adminLoginId}
                onChange={(e) => setAdminLoginId(e.target.value)}
                placeholder="Enter Admin ID"
                className="w-full h-11 px-3.5 rounded-xl border border-zinc-300 text-sm font-mono focus:outline-none focus:border-[#F97316]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={adminLoginPass}
                onChange={(e) => setAdminLoginPass(e.target.value)}
                placeholder="Enter Admin Password"
                className="w-full h-11 px-3.5 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-[#F97316]"
              />
            </div>
            {adminLoginError && (
              <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {adminLoginError}
              </p>
            )}
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#F97316] text-white text-sm font-bold hover:bg-[#EA580C] transition-colors shadow-sm"
            >
              Login to Admin Panel
            </button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-zinc-200" />
            </div>
            <div className="relative flex justify-center text-[11px]">
              <span className="bg-white px-3 text-zinc-400 font-medium">or cloud owner access</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignInAdmin}
            className="w-full h-10 rounded-xl border border-zinc-300 bg-white text-[#0B2A6B] text-xs font-bold hover:bg-zinc-50 flex items-center justify-center gap-2"
          >
            <Cloud className="w-4 h-4 text-[#0B2A6B]" />
            Continue with Owner Google Account
          </button>

          <div className="pt-2 border-t border-zinc-100 text-center">
            <button
              type="button"
              onClick={onBackToStore}
              className="text-xs font-semibold text-[#0B2A6B] hover:text-[#EA580C] inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Customer Marketplace
            </button>
          </div>
        </div>
      </div>
    );
  }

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
              {item.id === 'vendors' && (
                <span className="font-mono tabular-nums text-[11px] opacity-75">
                  {vendors.length}
                </span>
              )}
              {item.id === 'riders' && (
                <span className="font-mono tabular-nums text-[11px] opacity-90">
                  {pendingRiderApps.length > 0 ? (
                    <span className="bg-amber-400 text-[#0B2A6B] px-1.5 py-0.5 rounded font-bold">
                      +{pendingRiderApps.length}
                    </span>
                  ) : (
                    riders.length
                  )}
                </span>
              )}
              {item.id === 'customers' && (
                <span className="font-mono tabular-nums text-[11px] opacity-75">
                  {customers.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2">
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
            Connect Google Cloud Sync
          </button>
        )}

        <button
          type="button"
          onClick={onOpenRiderApp}
          className="w-full h-9 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-emerald-700 transition-colors"
        >
          <Bike className="w-3.5 h-3.5" />
          Open Rider Live App
        </button>

        <button
          type="button"
          onClick={onOpenVendorPortal}
          className="w-full h-9 rounded-lg bg-[#F97316]/90 text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#F97316] transition-colors"
        >
          <Store className="w-3.5 h-3.5" />
          Open Partner Shops
        </button>

        <button
          type="button"
          onClick={onBackToStore}
          className="w-full h-9 rounded-lg bg-white text-[#0B2A6B] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-orange-50 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Open Customer Store
        </button>

        <button
          type="button"
          onClick={onAdminLogout}
          className="w-full h-8 rounded-lg text-blue-200 hover:bg-white/10 hover:text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out Admin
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
                  <p className="text-xs font-medium text-zinc-500">Network Revenue</p>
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
                  <p className="text-xs font-medium text-zinc-500">Vendor Stores</p>
                  <p className="font-mono tabular-nums text-2xl font-bold text-[#0B2A6B] mt-1">
                    {vendors.filter((v) => v.isOpen).length} / {vendors.length}
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Open right now</p>
                </div>
                <div className="bg-white rounded-2xl border border-zinc-200 p-5">
                  <p className="text-xs font-medium text-zinc-500">Master Catalog</p>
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
                  onClick={() => setTab('vendors')}
                  className="bg-white rounded-2xl border border-zinc-200 p-5 text-left hover:border-[#F97316] transition-colors flex items-center justify-between"
                >
                  <div>
                    <p className="font-display text-base font-bold text-[#0B2A6B]">Vendor Stores</p>
                    <p className="text-xs text-zinc-500 mt-0.5">Create stores &amp; sync inventory</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5" />
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="bg-white rounded-2xl border border-zinc-200 p-5 text-left hover:border-[#F97316] transition-colors flex items-center justify-between"
                >
                  <div>
                    <p className="font-display text-base font-bold text-[#0B2A6B]">Dispatch Orders</p>
                    <p className="text-xs text-zinc-500 mt-0.5">Filter by vendor &amp; assign riders</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0B2A6B] flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('products')}
                  className="bg-white rounded-2xl border border-zinc-200 p-5 text-left hover:border-[#F97316] transition-colors flex items-center justify-between"
                >
                  <div>
                    <p className="font-display text-base font-bold text-[#0B2A6B]">Add Master Product</p>
                    <p className="text-xs text-zinc-500 mt-0.5">Push across all vendor stores</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center shrink-0">
                    <Plus className="w-5 h-5" />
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

          {/* LIVE FLEET MAP TAB */}
          {tab === 'fleet' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0B2A6B]">
                    Live Partner Shop &amp; Delivery Partner Tracking
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Track every Balinki rider heading to partner shops for pickup and delivering to customers in real time.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenRiderApp}
                  className="h-9 px-4 rounded-xl bg-[#F97316] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#EA580C]"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Launch Rider GPS Simulator
                </button>
              </div>

              <LiveRouteMap
                fleetMode
                vendors={vendors}
                riders={riders}
                activeOrders={stats.activeOrders}
                heightClass="h-80 sm:h-96"
              />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-zinc-100">
                    <h3 className="text-sm font-bold text-[#0B2A6B]">
                      Delivery Partner Live Locations ({riders.length})
                    </h3>
                  </div>
                  <div className="divide-y divide-zinc-100">
                    {riders.map((r) => {
                      const activeJob = stats.activeOrders.find(
                        (o) => o.riderId === r.id || o.riderName === r.name
                      );
                      return (
                        <div key={r.id} className="px-5 py-3.5 flex items-start justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <p className="font-bold text-[#0B2A6B]">{r.name}</p>
                            <p className="text-zinc-500 truncate">{r.vehicle}</p>
                            {activeJob ? (
                              <p className="text-[#EA580C] font-semibold mt-0.5 truncate">
                                {activeJob.orderNumber}: {getRiderStageLabel(activeJob.riderStage, activeJob.status)} ({activeJob.vendorName})
                              </p>
                            ) : (
                              <p className="text-zinc-400 mt-0.5">No active pickup job</p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <p
                              className={`font-bold ${
                                r.status === 'On Delivery'
                                  ? 'text-[#F97316]'
                                  : r.status === 'Available'
                                  ? 'text-emerald-700'
                                  : 'text-zinc-400'
                              }`}
                            >
                              {r.status}
                            </p>
                            <p className="font-mono text-[10px] text-zinc-500 mt-0.5 tabular-nums">
                              {typeof r.lat === 'number' && typeof r.lng === 'number'
                                ? `${r.lat.toFixed(4)}, ${r.lng.toFixed(4)}`
                                : 'No GPS yet'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-zinc-100">
                    <h3 className="text-sm font-bold text-[#0B2A6B]">
                      Active Pickup → Drop Routes ({stats.activeOrders.length})
                    </h3>
                  </div>
                  {stats.activeOrders.length === 0 ? (
                    <p className="text-xs text-zinc-500 text-center py-10">
                      No active deliveries right now.
                    </p>
                  ) : (
                    <div className="divide-y divide-zinc-100">
                      {stats.activeOrders.map((o) => (
                        <div key={o.id} className="px-5 py-3.5 space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-[#0B2A6B]">{o.orderNumber}</span>
                            <span className="text-[11px] font-semibold text-[#EA580C]">
                              {o.status === 'Packed' ? 'Ready for Pickup' : o.status}
                            </span>
                          </div>
                          <p className="text-zinc-700 truncate">
                            <strong>Pickup:</strong> {o.vendorName}
                          </p>
                          <p className="text-zinc-600 truncate">
                            <strong>Drop:</strong> {o.customerName} · {o.deliveryAddress}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            Rider: {o.riderName || 'Unassigned'} ·{' '}
                            {getRiderStageLabel(o.riderStage, o.status)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* VENDOR STORES TAB */}
          {tab === 'vendors' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <form
                onSubmit={submitVendor}
                className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3.5 lg:sticky lg:top-24"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#0B2A6B]">
                    {editingVendorId ? 'Edit Vendor Store' : 'Add Vendor Store'}
                  </h2>
                  {editingVendorId && (
                    <button
                      type="button"
                      onClick={resetVendorForm}
                      className="text-xs text-zinc-500 hover:text-zinc-900"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Store Name</label>
                  <input
                    type="text"
                    required
                    value={vName}
                    onChange={(e) => setVName(e.target.value)}
                    placeholder="e.g., Balinki Hub — Birni"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Owner Name</label>
                    <input
                      type="text"
                      required
                      value={vOwner}
                      onChange={(e) => setVOwner(e.target.value)}
                      placeholder="Full name"
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Access PIN</label>
                    <input
                      type="text"
                      required
                      maxLength={8}
                      value={vPin}
                      onChange={(e) => setVPin(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={vEmail}
                      onChange={(e) => setVEmail(e.target.value)}
                      placeholder="store@balinki.in"
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Phone</label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={vPhone}
                      onChange={(e) => setVPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit"
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Address</label>
                  <input
                    type="text"
                    value={vAddress}
                    onChange={(e) => setVAddress(e.target.value)}
                    placeholder="Road, landmark"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">City</label>
                    <input
                      type="text"
                      value={vCity}
                      onChange={(e) => setVCity(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">PIN Code</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={vPinCode}
                      onChange={(e) => setVPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Latitude</label>
                    <input
                      type="number"
                      step="0.0001"
                      value={vLat}
                      onChange={(e) => setVLat(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Longitude</label>
                    <input
                      type="number"
                      step="0.0001"
                      value={vLng}
                      onChange={(e) => setVLng(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Radius (km)</label>
                    <input
                      type="number"
                      min={0.5}
                      max={50}
                      step={0.5}
                      value={vRadius}
                      onChange={(e) => setVRadius(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">ETA (min)</label>
                    <input
                      type="number"
                      min={5}
                      max={120}
                      value={vEta}
                      onChange={(e) => setVEta(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vIsOpen}
                    onChange={(e) => setVIsOpen(e.target.checked)}
                    className="rounded border-zinc-300 text-[#F97316] focus:ring-[#F97316]"
                  />
                  Store Open for Customer Orders
                </label>
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#F97316] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#EA580C]"
                >
                  <Plus className="w-4 h-4" />
                  {editingVendorId ? 'Update Vendor Store' : 'Create Vendor Store'}
                </button>
              </form>

              <div className="lg:col-span-2 grid grid-cols-1 gap-4">
                {vendors.map((v) => {
                  const vInvCount = vendorInventory.filter((i) => i.vendorId === v.id).length;
                  const vOrders = orders.filter((o) => (o.vendorId ?? 'vendor-main') === v.id);
                  const vActive = vOrders.filter(
                    (o) => o.status !== 'Delivered' && o.status !== 'Cancelled'
                  ).length;
                  const vRevenue = vOrders
                    .filter((o) => o.status !== 'Cancelled')
                    .reduce((sum, o) => sum + o.grandTotal, 0);
                  return (
                    <div
                      key={v.id}
                      className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="font-display text-base font-bold text-[#0B2A6B] truncate">
                              {v.name}
                            </h3>
                            <span
                              className={`text-[11px] font-bold ${
                                v.isOpen ? 'text-emerald-700' : 'text-zinc-400'
                              }`}
                            >
                              {v.isOpen ? 'Open' : 'Closed'}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            Owner: {v.ownerName} · <span className="font-mono">{v.phone}</span> · PIN:{' '}
                            <span className="font-mono font-bold text-[#0B2A6B]">{v.accessPin}</span>
                          </p>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            {v.address}, {v.city} ({v.pinCode}) · {v.expressDeliveryMinutes} min /{' '}
                            {v.expressRadiusKm} km
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditVendor(v)}
                            className="p-2 text-zinc-500 hover:text-[#0B2A6B]"
                            aria-label={`Edit ${v.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {vendors.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteVendor(v.id);
                                flash('Vendor store removed.');
                              }}
                              className="p-2 text-zinc-400 hover:text-red-600"
                              aria-label={`Delete ${v.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3 pt-3 border-t border-zinc-100 text-xs">
                        <div>
                          <p className="text-zinc-400">Inventory Items</p>
                          <p className="font-mono tabular-nums font-bold text-[#0B2A6B] mt-0.5">
                            {vInvCount}
                          </p>
                        </div>
                        <div>
                          <p className="text-zinc-400">Active Orders</p>
                          <p className="font-mono tabular-nums font-bold text-[#F97316] mt-0.5">
                            {vActive}
                          </p>
                        </div>
                        <div>
                          <p className="text-zinc-400">Store Revenue</p>
                          <p className="font-mono tabular-nums font-bold text-[#0B2A6B] mt-0.5">
                            {formatINR(vRevenue)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await onSyncMasterToVendor(v.id);
                            flash(`Synced master products to ${v.name}`);
                          }}
                          className="h-8 px-3 rounded-lg bg-orange-50 border border-orange-200 text-[#C2410C] text-[11px] font-bold inline-flex items-center gap-1.5 hover:bg-orange-100"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Sync Master Products
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onSaveVendor({ ...v, isOpen: !v.isOpen }, false);
                            flash(`${v.name} marked ${v.isOpen ? 'Closed' : 'Open'}`);
                          }}
                          className="h-8 px-3 rounded-lg border border-zinc-200 text-zinc-700 text-[11px] font-semibold hover:bg-zinc-50"
                        >
                          Mark {v.isOpen ? 'Closed' : 'Open'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setVendorFilter(v.id);
                            setTab('orders');
                          }}
                          className="h-8 px-3 rounded-lg border border-zinc-200 text-[#0B2A6B] text-[11px] font-semibold hover:bg-zinc-50"
                        >
                          View Store Orders
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ORDERS & DISPATCH TAB */}
          {tab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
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
                <select
                  value={vendorFilter}
                  onChange={(e) => setVendorFilter(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-[#0B2A6B] focus:outline-none focus:border-[#F97316]"
                  aria-label="Filter orders by vendor store"
                >
                  <option value="all">All Vendor Stores</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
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
                          <th className="py-3.5 px-5">Order / Store</th>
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
                          const storeLabel =
                            order.vendorName ??
                            vendors.find((v) => v.id === (order.vendorId ?? 'vendor-main'))?.name ??
                            'Main Store';
                          return (
                            <tr key={order.id} className="hover:bg-zinc-50/70 align-top">
                              <td className="py-4 px-5">
                                <p className="font-mono font-bold text-[#0B2A6B]">{order.orderNumber}</p>
                                <p className="text-[11px] font-semibold text-zinc-700 mt-0.5 truncate max-w-[190px]">
                                  {storeLabel}
                                </p>
                                <p className="text-[11px] text-zinc-500 mt-0.5 max-w-[190px] truncate">
                                  {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                                </p>
                                <p className="text-[11px] font-medium text-[#EA580C] mt-1">
                                  {order.deliveryMode === 'express' ? 'Express 10-min' : 'Standard'} · {order.distanceKm.toFixed(1)} km
                                </p>
                                {order.deliveryOtp && (
                                  <p className="text-[10px] font-mono font-bold mt-1 text-[#0B2A6B] flex items-center gap-1">
                                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                    OTP: {order.deliveryOtp}
                                    {order.otpVerified ? ' (Verified)' : ''}
                                  </p>
                                )}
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
                                      {r.riderCode ? `${r.riderCode} · ` : ''}{r.name} ({r.status})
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
                                    <option key={s} value={s}>
                                      {s === 'Packed' ? 'Ready for Pickup' : s}
                                    </option>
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

          {/* CUSTOMERS LIST TAB */}
          {tab === 'customers' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0B2A6B]">
                    All Signed-Up Customers ({filteredCustomers.length})
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Customers who signed up via direct Google Login or Phone + Address OTP signup.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search name, phone, email..."
                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-zinc-200 bg-white text-xs focus:outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
                {filteredCustomers.length === 0 ? (
                  <p className="text-sm text-zinc-500 text-center py-14">
                    No customers signed up yet. Customers appear here automatically after Google or Phone signup.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-100 text-zinc-500">
                          <th className="py-3.5 px-5">Customer Name</th>
                          <th className="py-3.5 px-4">Phone / Email</th>
                          <th className="py-3.5 px-4">Full Address</th>
                          <th className="py-3.5 px-4">Signup Via</th>
                          <th className="py-3.5 px-4 text-right">Orders</th>
                          <th className="py-3.5 px-5 text-right">Spent</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {filteredCustomers.map((c) => {
                          const cOrders = orders.filter(
                            (o) =>
                              o.userId === c.uid ||
                              (c.phone && o.customerPhone === c.phone)
                          );
                          const spent = cOrders
                            .filter((o) => o.status !== 'Cancelled')
                            .reduce((s, o) => s + o.grandTotal, 0);
                          return (
                            <tr key={c.uid} className="hover:bg-zinc-50/70 align-top">
                              <td className="py-3.5 px-5">
                                <p className="font-bold text-[#0B2A6B]">{c.fullName}</p>
                                <p className="text-[10px] text-zinc-400 mt-0.5">
                                  Joined {new Date(c.createdAt).toLocaleDateString()}
                                </p>
                              </td>
                              <td className="py-3.5 px-4">
                                <p className="font-mono text-zinc-800">{c.phone || '—'}</p>
                                {c.email && (
                                  <p className="text-[11px] text-zinc-500 truncate max-w-[180px]">
                                    {c.email}
                                  </p>
                                )}
                              </td>
                              <td className="py-3.5 px-4 max-w-[240px] text-zinc-600">
                                {c.address
                                  ? `${c.address}${c.landmark ? `, ${c.landmark}` : ''}, ${c.city ?? ''} ${c.pinCode ?? ''}`
                                  : 'Not added yet'}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase ${
                                    c.signupMethod === 'google'
                                      ? 'bg-blue-50 text-[#0B2A6B]'
                                      : 'bg-orange-50 text-[#C2410C]'
                                  }`}
                                >
                                  {c.signupMethod === 'google' ? 'Google' : 'Phone'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                                {cOrders.length}
                              </td>
                              <td className="py-3.5 px-5 text-right font-mono tabular-nums font-bold text-[#0B2A6B]">
                                {formatINR(spent)}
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

          {/* RIDERS & APPROVAL QUEUE TAB */}
          {tab === 'riders' && (
            <div className="space-y-6">
              {/* Pending Rider Applications */}
              {pendingRiderApps.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#0B2A6B]">
                        Pending Rider Approvals ({pendingRiderApps.length})
                      </h2>
                      <p className="text-xs text-amber-800">
                        Review Aadhaar &amp; Bike Number before approving. Approving automatically generates a Rider ID and lists the rider in your fleet.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {pendingRiderApps.map((app) => (
                      <div
                        key={app.id}
                        className="bg-white rounded-xl border border-amber-200 p-4 space-y-2.5 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-sm text-[#0B2A6B]">{app.fullName}</p>
                            <p className="font-mono text-zinc-500">{app.phone}</p>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                            Waiting
                          </span>
                        </div>
                        <p className="text-zinc-600">
                          <strong>Address:</strong> {app.address}
                        </p>
                        <div className="grid grid-cols-2 gap-2 font-mono text-[11px] bg-zinc-50 rounded-lg p-2.5">
                          <div>
                            <span className="text-zinc-400 block font-sans">Aadhaar</span>
                            {app.aadhaarNumber}
                          </div>
                          <div>
                            <span className="text-zinc-400 block font-sans">Bike Number</span>
                            {app.bikeNumber} ({app.vehicleType})
                          </div>
                        </div>
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={async () => {
                              const approved = await onApproveRiderApplication(app.id);
                              if (approved) {
                                flash(`Approved ${approved.name}! Created ID: ${approved.riderCode}`);
                              }
                            }}
                            className="flex-1 h-9 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700"
                          >
                            Approve &amp; Create ID
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await onRejectRiderApplication(app.id);
                              flash(`Rejected application for ${app.fullName}.`);
                            }}
                            className="h-9 px-3 rounded-lg border border-red-200 text-red-700 font-semibold hover:bg-red-50"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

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
                              <h3 className="text-sm font-bold text-[#0B2A6B] truncate">
                                {rider.name}
                                {rider.riderCode && (
                                  <span className="ml-1.5 font-mono text-[10px] text-[#EA580C]">
                                    {rider.riderCode}
                                  </span>
                                )}
                              </h3>
                              <p className="text-xs text-zinc-500 flex items-center gap-1 font-mono mt-0.5">
                                <Phone className="w-3 h-3" />
                                {rider.phone}
                              </p>
                              <p className="text-xs text-zinc-600 mt-1 truncate">
                                {rider.bikeNumber ? `${rider.bikeNumber} · ` : ''}{rider.vehicle}
                              </p>
                              {rider.aadhaarNumber && (
                                <p className="text-[11px] font-mono text-zinc-500 truncate mt-0.5">
                                  Aadhaar: {rider.aadhaarNumber}
                                </p>
                              )}
                              {rider.address && (
                                <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                                  {rider.address}
                                </p>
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
            </div>
          )}

          {/* PRODUCTS TAB */}
          {tab === 'products' && (
            <div className="space-y-6">
              <BulkProductUpload
                categories={categories}
                vendorCount={vendors.length}
                onImportProducts={async (items, syncAll) => {
                  await onBulkImportProducts(items, syncAll);
                  flash(`Imported ${items.length} products successfully.`);
                }}
              />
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
                {!editingProdId && (
                  <label className="flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pSyncAllVendors}
                      onChange={(e) => setPSyncAllVendors(e.target.checked)}
                      className="rounded border-zinc-300 text-[#F97316] focus:ring-[#F97316]"
                    />
                    Push automatically to all {vendors.length} vendor stores
                  </label>
                )}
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
