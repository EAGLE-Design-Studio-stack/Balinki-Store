import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bike,
  Check,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Store,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/seedData';
import type {
  Category,
  Order,
  OrderStatus,
  Product,
  VendorInventoryItem,
  VendorStore,
} from '../types';
import { formatINR } from '../lib/geo';
import { sanitizeId } from '../lib/storage';
import { getRiderStageLabel } from './LiveRouteMap';
import { ProductVisual } from './ProductArtwork';

interface VendorDashboardProps {
  vendors: VendorStore[];
  activeVendor: VendorStore | null;
  categories: Category[];
  masterProducts: Product[];
  vendorInventory: VendorInventoryItem[];
  orders: Order[];
  onLoginVendor: (vendorId: string) => void;
  onLogoutVendor: () => void;
  onRegisterShop: (vendor: VendorStore) => Promise<void>;
  onBackToStore: () => void;
  onUpdateVendorProfile: (vendor: VendorStore) => Promise<void>;
  onUpdateInventoryItem: (item: VendorInventoryItem) => Promise<void>;
  onAddCustomProduct: (vendorId: string, item: VendorInventoryItem) => Promise<void>;
  onDeleteCustomProduct: (invId: string) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
}

type VendorTab = 'overview' | 'orders' | 'inventory' | 'settings';

const SHOP_CATEGORIES = [
  'Gifts & Stationery',
  'Toys & Party Supplies',
  'Books, Art & Gifts',
  'Wholesale & Return Gifts',
  'General Store & Essentials',
  'Decor & Crafts',
];

const NAV_ITEMS: { id: VendorTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Shop Dashboard', icon: LayoutDashboard },
  { id: 'orders', label: 'Pickup Orders', icon: ShoppingBag },
  { id: 'inventory', label: 'My Inventory', icon: Package },
  { id: 'settings', label: 'Shop Settings', icon: Settings },
];

interface DraftRow {
  price: string;
  mrp: string;
  stock: string;
}

export const VendorDashboard: React.FC<VendorDashboardProps> = ({
  vendors,
  activeVendor,
  categories,
  masterProducts,
  vendorInventory,
  orders,
  onLoginVendor,
  onLogoutVendor,
  onRegisterShop,
  onBackToStore,
  onUpdateVendorProfile,
  onUpdateInventoryItem,
  onAddCustomProduct,
  onDeleteCustomProduct,
  onUpdateOrderStatus,
}) => {
  // Login vs Self-Register mode
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [selectedLoginVendorId, setSelectedLoginVendorId] = useState<string>(vendors[0]?.id ?? '');
  const [pinInput, setPinInput] = useState('');
  const [loginError, setLoginError] = useState('');

  // New Shop Registration State
  const [regName, setRegName] = useState('');
  const [regCat, setRegCat] = useState(SHOP_CATEGORIES[0]);
  const [regDesc, setRegDesc] = useState('');
  const [regOwner, setRegOwner] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regCity, setRegCity] = useState('Sariya, Giridih');
  const [regPinCode, setRegPinCode] = useState('825320');
  const [regLat, setRegLat] = useState('24.1680');
  const [regLng, setRegLng] = useState('85.8590');
  const [regRadius, setRegRadius] = useState('5');
  const [regEta, setRegEta] = useState('12');
  const [regPrep, setRegPrep] = useState('5');
  const [regInstant, setRegInstant] = useState(true);
  const [regError, setRegError] = useState('');

  // Dashboard state
  const [tab, setTab] = useState<VendorTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [invSearch, setInvSearch] = useState('');
  const [invFilter, setInvFilter] = useState<'all' | 'available' | 'hidden' | 'low' | 'custom'>('all');
  const [drafts, setDrafts] = useState<Record<string, DraftRow>>({});

  // Custom Store-Only Product Form
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [cName, setCName] = useState('');
  const [cPack, setCPack] = useState('1 pc');
  const [cDesc, setCDesc] = useState('');
  const [cPrice, setCPrice] = useState('299');
  const [cMrp, setCMrp] = useState('399');
  const [cStock, setCStock] = useState('15');
  const [cCats, setCCats] = useState<string[]>(['gifts']);
  const [cImageUrl, setCImageUrl] = useState('');

  // Settings form
  const [storeForm, setStoreForm] = useState<VendorStore | null>(activeVendor);

  useEffect(() => {
    setStoreForm(activeVendor);
  }, [activeVendor]);

  useEffect(() => {
    if (!selectedLoginVendorId && vendors[0]) {
      setSelectedLoginVendorId(vendors[0].id);
    }
  }, [vendors, selectedLoginVendorId]);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3200);
  };

  // Shop-specific orders ONLY
  const vendorOrders = useMemo(() => {
    if (!activeVendor) return [];
    return orders.filter((o) => (o.vendorId ?? 'vendor-main') === activeVendor.id);
  }, [orders, activeVendor]);

  // Merged inventory rows for active shop
  const inventoryRows = useMemo(() => {
    if (!activeVendor) return [];
    const invByProd = new Map<string, VendorInventoryItem>();
    vendorInventory.forEach((item) => {
      if (item.vendorId === activeVendor.id) {
        invByProd.set(item.productId, item);
      }
    });

    const masterRows = masterProducts.map((p) => {
      const inv = invByProd.get(p.id);
      const merged: VendorInventoryItem = inv ?? {
        id: `${activeVendor.id}__${p.id}`,
        vendorId: activeVendor.id,
        productId: p.id,
        price: p.price,
        mrp: p.mrp,
        stock: p.stock,
        available: p.stock > 0,
      };
      return {
        inv: merged,
        name: inv?.name ?? p.name,
        description: inv?.description ?? p.description,
        packSize: inv?.packSize ?? p.packSize,
        imageUrl: inv?.imageUrl ?? p.imageUrl,
        artworkKey: inv?.artworkKey ?? p.artworkKey,
        categories: inv?.categories ?? p.categories,
        isCustom: false,
      };
    });

    const customRows = vendorInventory
      .filter((item) => item.vendorId === activeVendor.id && item.isCustom)
      .map((inv) => ({
        inv,
        name: inv.name ?? 'Custom Store Item',
        description: inv.description ?? '',
        packSize: inv.packSize ?? '1 pc',
        imageUrl: inv.imageUrl,
        artworkKey: inv.artworkKey ?? 'wrap',
        categories: inv.categories ?? ['others'],
        isCustom: true,
      }));

    return [...customRows, ...masterRows];
  }, [activeVendor, masterProducts, vendorInventory]);

  const stats = useMemo(() => {
    const newOrders = vendorOrders.filter((o) => o.status === 'Order Placed');
    const readyForPickup = vendorOrders.filter((o) => o.status === 'Packed');
    const activeOrders = vendorOrders.filter(
      (o) => o.status !== 'Delivered' && o.status !== 'Cancelled'
    );
    const revenue = vendorOrders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.itemTotal, 0);
    const lowStock = inventoryRows.filter((r) => r.inv.stock <= 10).length;
    const availableCount = inventoryRows.filter((r) => r.inv.available).length;
    return { newOrders, readyForPickup, activeOrders, revenue, lowStock, availableCount };
  }, [vendorOrders, inventoryRows]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return vendorOrders;
    return vendorOrders.filter((o) => o.status === orderFilter);
  }, [vendorOrders, orderFilter]);

  const filteredInventory = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return inventoryRows.filter((row) => {
      if (invFilter === 'available' && !row.inv.available) return false;
      if (invFilter === 'hidden' && row.inv.available) return false;
      if (invFilter === 'low' && row.inv.stock > 10) return false;
      if (invFilter === 'custom' && !row.isCustom) return false;
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        row.categories.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [inventoryRows, invSearch, invFilter]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = vendors.find((v) => v.id === selectedLoginVendorId);
    if (!target) {
      setLoginError('Select a shop to continue.');
      return;
    }
    if (pinInput.trim() !== target.accessPin) {
      setLoginError('Incorrect Access PIN for this shop.');
      return;
    }
    setLoginError('');
    setPinInput('');
    setDrafts({});
    setTab('overview');
    onLoginVendor(target.id);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = regPhone.replace(/\D/g, '');
    if (!regName.trim() || !regOwner.trim() || digits.length < 10) {
      setRegError('Enter shop name, owner name, and a valid 10-digit mobile number.');
      return;
    }
    if (regPin.trim().length < 4) {
      setRegError('Choose a 4+ digit Access PIN for your shop account.');
      return;
    }
    setRegError('');
    const newId = `vendor-${sanitizeId(regName, 'shop')}-${Date.now().toString(36).slice(-4)}`;
    const newShop: VendorStore = {
      id: newId,
      name: regName.trim(),
      ownerName: regOwner.trim(),
      ownerEmail: regEmail.trim() || `${sanitizeId(regName, 'shop')}@balinki.in`,
      phone: digits.slice(0, 10),
      accessPin: regPin.trim(),
      address: regAddress.trim() || 'Main Road, Sariya',
      city: regCity.trim() || 'Giridih, Jharkhand',
      pinCode: regPinCode.replace(/\D/g, '').slice(0, 6) || '825320',
      lat: Number(regLat) || 24.168,
      lng: Number(regLng) || 85.859,
      expressRadiusKm: Math.min(50, Math.max(0.5, Number(regRadius) || 5)),
      expressDeliveryMinutes: Math.min(120, Math.max(5, Math.round(Number(regEta) || 12))),
      isOpen: true,
      active: true,
      shopCategory: regCat,
      description: regDesc.trim() || `${regCat} partner shop on Balinki Instant Delivery.`,
      prepTimeMinutes: Math.max(2, Math.round(Number(regPrep) || 5)),
      readyForInstantDelivery: regInstant,
      approvalStatus: 'Approved',
      accentColor: '#F97316',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await onRegisterShop(newShop);
    onLoginVendor(newId);
    setTab('overview');
  };

  const getDraft = (inv: VendorInventoryItem): DraftRow =>
    drafts[inv.id] ?? {
      price: String(inv.price),
      mrp: String(inv.mrp),
      stock: String(inv.stock),
    };

  const setDraftField = (inv: VendorInventoryItem, field: keyof DraftRow, value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [inv.id]: {
        ...(prev[inv.id] ?? {
          price: String(inv.price),
          mrp: String(inv.mrp),
          stock: String(inv.stock),
        }),
        [field]: value,
      },
    }));
  };

  const isRowDirty = (inv: VendorInventoryItem) => {
    const d = drafts[inv.id];
    if (!d) return false;
    return (
      Number(d.price) !== inv.price ||
      Number(d.mrp) !== inv.mrp ||
      Math.round(Number(d.stock)) !== inv.stock
    );
  };

  const saveRow = async (inv: VendorInventoryItem, name: string) => {
    const d = getDraft(inv);
    const nextPrice = Math.max(0, Number(d.price) || 0);
    const nextMrp = Math.max(nextPrice, Number(d.mrp) || 0);
    const nextStock = Math.max(0, Math.round(Number(d.stock) || 0));
    await onUpdateInventoryItem({
      ...inv,
      price: nextPrice,
      mrp: nextMrp,
      stock: nextStock,
      updatedAt: new Date().toISOString(),
    });
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[inv.id];
      return next;
    });
    flash(`Saved ${name}`);
  };

  const handleCustomImageUpload = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 400_000) {
      flash('Use an image under 400 KB or paste an image URL.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const toggleCustomCat = (slug: string) => {
    setCCats((prev) => {
      if (prev.includes(slug)) return prev.length > 1 ? prev.filter((s) => s !== slug) : prev;
      return prev.length < 10 ? [...prev, slug] : prev;
    });
  };

  const submitCustomProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVendor || !cName.trim()) return;
    const productId = `custom-${sanitizeId(cName, 'item')}-${Date.now().toString(36).slice(-4)}`;
    const invId = `${activeVendor.id}__${productId}`;
    const priceNum = Math.max(0, Number(cPrice) || 0);
    const mrpNum = Math.max(priceNum, Number(cMrp) || 0);
    const stockNum = Math.max(0, Math.round(Number(cStock) || 0));
    await onAddCustomProduct(activeVendor.id, {
      id: invId,
      vendorId: activeVendor.id,
      productId,
      name: cName.trim(),
      description: cDesc.trim() || `${cName.trim()} sold by ${activeVendor.name}.`,
      packSize: cPack.trim() || '1 pc',
      price: priceNum,
      mrp: mrpNum,
      stock: stockNum,
      available: stockNum > 0,
      isCustom: true,
      imageUrl: cImageUrl.trim() && cImageUrl.trim().length <= 600 ? cImageUrl.trim() : undefined,
      artworkKey: !cImageUrl.trim() ? 'wrap' : undefined,
      categories: cCats.length ? cCats : ['others'],
      featured: false,
      updatedAt: new Date().toISOString(),
    });
    setCName('');
    setCPack('1 pc');
    setCDesc('');
    setCPrice('299');
    setCMrp('399');
    setCStock('15');
    setCCats(['gifts']);
    setCImageUrl('');
    setShowCustomForm(false);
    flash('Shop product added.');
  };

  const submitSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeForm) return;
    await onUpdateVendorProfile({
      ...storeForm,
      updatedAt: new Date().toISOString(),
    });
    flash('Shop profile updated.');
  };

  // RENDER SHOP PARTNER LOGIN & SELF-LISTING SCREEN
  if (!activeVendor) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex flex-col justify-center items-center p-4 sm:p-8 text-[#0B1C3D]">
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-5 bg-white rounded-3xl border border-zinc-200 overflow-hidden shadow-sm">
          {/* Left Navy Column */}
          <div className="md:col-span-2 bg-[#0B2A6B] text-white p-7 flex flex-col justify-between gap-6">
            <div>
              <div className="bg-white rounded-xl px-3.5 py-2.5 inline-flex items-center justify-center shadow-sm">
                <img
                  src={BRAND_LOGO_URL}
                  alt="Balinki Stationery and Gift Shop"
                  className="h-10 w-auto object-contain"
                />
              </div>
              <h1 className="font-display text-2xl font-bold mt-6 leading-tight">
                Balinki Partner Shops
              </h1>
              <p className="text-xs text-blue-100/90 mt-2 leading-relaxed">
                List your local shop on Balinki. Customers order directly from your store, you pack it ready for pickup, and Balinki delivery partners pick up &amp; deliver with live tracking.
              </p>
              <div className="mt-5 space-y-2 text-[11px] text-blue-100">
                <p>1. List your shop &amp; stock</p>
                <p>2. Receive orders in your shop account</p>
                <p>3. Mark Ready for Pickup</p>
                <p>4. Balinki rider picks up &amp; delivers</p>
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t border-white/15">
              <p className="text-[11px] font-semibold text-amber-300 tracking-wide">
                Listed Demo Shops (Click to autofill)
              </p>
              <div className="space-y-1.5 text-[11px] text-blue-100">
                {vendors.slice(0, 4).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setSelectedLoginVendorId(v.id);
                      setPinInput(v.accessPin);
                      setLoginError('');
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors text-left"
                  >
                    <span className="truncate pr-2">{v.name}</span>
                    <span className="font-mono font-bold text-amber-300 shrink-0">{v.accessPin}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Form Column */}
          <div className="md:col-span-3 p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="flex rounded-xl bg-zinc-100 p-1">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`flex-1 h-9 rounded-lg text-xs font-bold transition-colors ${
                    authMode === 'login'
                      ? 'bg-white text-[#0B2A6B] shadow-sm'
                      : 'text-zinc-600 hover:text-[#0B2A6B]'
                  }`}
                >
                  Shop Login
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className={`flex-1 h-9 rounded-lg text-xs font-bold transition-colors ${
                    authMode === 'register'
                      ? 'bg-[#F97316] text-white shadow-sm'
                      : 'text-zinc-600 hover:text-[#0B2A6B]'
                  }`}
                >
                  + List Your Shop
                </button>
              </div>

              {authMode === 'login' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0B2A6B]">
                      Sign in to your Shop Account
                    </h2>
                    <p className="text-xs text-zinc-500 mt-1">
                      Manage your own inventory and pack incoming orders for Balinki pickup.
                    </p>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {vendors.map((v) => {
                      const selected = selectedLoginVendorId === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setSelectedLoginVendorId(v.id);
                            setLoginError('');
                          }}
                          className={`w-full text-left px-4 py-3 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                            selected
                              ? 'border-[#F97316] bg-orange-50/60'
                              : 'border-zinc-200 hover:border-zinc-300 bg-white'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#0B2A6B] truncate">{v.name}</p>
                            <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                              {v.shopCategory || 'Partner Shop'} · {v.ownerName}
                            </p>
                          </div>
                          <span
                            className={`text-[11px] font-semibold shrink-0 ${
                              v.isOpen ? 'text-emerald-700' : 'text-zinc-400'
                            }`}
                          >
                            {v.isOpen ? 'Open' : 'Closed'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <label htmlFor="vendor-pin" className="block text-xs font-semibold text-zinc-700 mb-1.5">
                      Shop Access PIN
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="vendor-pin"
                        type="password"
                        inputMode="numeric"
                        maxLength={8}
                        value={pinInput}
                        onChange={(e) => {
                          setPinInput(e.target.value);
                          setLoginError('');
                        }}
                        placeholder="Enter 4-digit PIN"
                        className="w-full h-11 pl-10 pr-4 rounded-xl border border-zinc-300 font-mono text-sm focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                    {loginError && <p className="text-xs text-red-600 mt-1.5 font-medium">{loginError}</p>}
                  </div>

                  <button
                    type="submit"
                    className="w-full h-11 rounded-xl bg-[#F97316] text-white text-sm font-bold hover:bg-[#EA580C] transition-colors"
                  >
                    Open Shop Dashboard
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0B2A6B]">
                      List Your Shop for Instant Delivery
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Your shop gets its own account and starter catalog. Balinki handles rider pickup &amp; delivery.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Shop Name</label>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="e.g., Verma Novelty & Toys"
                        className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Shop Category</label>
                      <select
                        value={regCat}
                        onChange={(e) => setRegCat(e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 text-xs bg-white focus:outline-none focus:border-[#F97316]"
                      >
                        {SHOP_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Owner Name</label>
                      <input
                        type="text"
                        required
                        value={regOwner}
                        onChange={(e) => setRegOwner(e.target.value)}
                        placeholder="Your full name"
                        className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Mobile Number</label>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="10-digit mobile"
                        className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Email (optional)</label>
                      <input
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="shop@example.com"
                        className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Create Login PIN</label>
                      <input
                        type="text"
                        required
                        maxLength={8}
                        value={regPin}
                        onChange={(e) => setRegPin(e.target.value)}
                        placeholder="4-digit PIN (e.g. 5555)"
                        className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Shop Pickup Address</label>
                    <input
                      type="text"
                      required
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      placeholder="Street, landmark where Balinki rider picks up"
                      className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 mb-1">PIN Code</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={regPinCode}
                        onChange={(e) => setRegPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Prep (min)</label>
                      <input
                        type="number"
                        min={2}
                        max={60}
                        value={regPrep}
                        onChange={(e) => setRegPrep(e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Radius (km)</label>
                      <input
                        type="number"
                        min={1}
                        max={25}
                        value={regRadius}
                        onChange={(e) => setRegRadius(e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 mb-1">ETA (min)</label>
                      <input
                        type="number"
                        min={8}
                        max={90}
                        value={regEta}
                        onChange={(e) => setRegEta(e.target.value)}
                        className="w-full h-9 px-2.5 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={regCity}
                      onChange={(e) => setRegCity(e.target.value)}
                      placeholder="City"
                      className="h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        step="0.0001"
                        value={regLat}
                        onChange={(e) => setRegLat(e.target.value)}
                        placeholder="Lat"
                        className="w-1/2 h-9 px-2 rounded-lg border border-zinc-300 text-[11px] font-mono focus:outline-none focus:border-[#F97316]"
                      />
                      <input
                        type="number"
                        step="0.0001"
                        value={regLng}
                        onChange={(e) => setRegLng(e.target.value)}
                        placeholder="Lng"
                        className="w-1/2 h-9 px-2 rounded-lg border border-zinc-300 text-[11px] font-mono focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                  </div>

                  <input
                    type="text"
                    value={regDesc}
                    onChange={(e) => setRegDesc(e.target.value)}
                    placeholder="Short tagline (e.g., Fast gift wrapping & school kits)"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                  />

                  <label className="flex items-center gap-2 text-xs font-semibold text-zinc-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={regInstant}
                      onChange={(e) => setRegInstant(e.target.checked)}
                      className="rounded border-zinc-300 text-[#F97316] focus:ring-[#F97316]"
                    />
                    Ready for Instant Delivery pickup immediately
                  </label>

                  {regError && <p className="text-xs text-red-600 font-medium">{regError}</p>}

                  <button
                    type="submit"
                    className="w-full h-11 rounded-xl bg-[#0B2A6B] text-white text-sm font-bold hover:bg-[#123784] transition-colors"
                  >
                    Register &amp; Open My Shop
                  </button>
                </form>
              )}
            </div>

            <div className="pt-5 mt-5 border-t border-zinc-100 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={onBackToStore}
                className="inline-flex items-center gap-1.5 font-semibold text-[#0B2A6B] hover:text-[#EA580C]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Marketplace
              </button>
              <a href="#/admin" className="font-semibold text-zinc-500 hover:text-[#0B2A6B]">
                Balinki Admin Dispatch →
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentTabTitle = NAV_ITEMS.find((n) => n.id === tab)?.label ?? 'Shop Dashboard';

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
          Partner Shop Portal
        </p>
        <div className="mt-3 rounded-xl bg-white/10 px-3 py-2.5 text-xs">
          <p className="font-bold text-white truncate">{activeVendor.name}</p>
          <p className="text-[11px] text-blue-200 truncate mt-0.5">
            {activeVendor.shopCategory || 'Listed Shop'} · {activeVendor.ownerName}
          </p>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Shop navigation">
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
              {item.id === 'inventory' && (
                <span className="font-mono tabular-nums text-[11px] opacity-75">
                  {inventoryRows.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2">
        <div className="rounded-lg bg-white/10 px-3 py-2 text-[11px] text-blue-100 flex items-center gap-2">
          <Bike className="w-4 h-4 text-amber-300 shrink-0" />
          <span>Delivery handled centrally by Balinki Riders</span>
        </div>
        <button
          type="button"
          onClick={onLogoutVendor}
          className="w-full h-9 rounded-lg bg-white/15 text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-white/25 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Switch / Sign Out
        </button>
        <button
          type="button"
          onClick={onBackToStore}
          className="w-full h-9 rounded-lg bg-white text-[#0B2A6B] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-orange-50 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Customer Marketplace
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F6FA] text-[#0B1C3D]">
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        {SidebarContent}
      </aside>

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

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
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
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#0B2A6B] truncate">
              {currentTabTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {notice && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                <Check className="w-3.5 h-3.5" />
                {notice}
              </span>
            )}
            <button
              type="button"
              onClick={async () => {
                await onUpdateVendorProfile({
                  ...activeVendor,
                  isOpen: !activeVendor.isOpen,
                  readyForInstantDelivery: !activeVendor.isOpen,
                  updatedAt: new Date().toISOString(),
                });
                flash(
                  activeVendor.isOpen
                    ? 'Shop paused for new orders.'
                    : 'Shop is Open & Ready for Instant Delivery!'
                );
              }}
              className={`h-8 px-3 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
                activeVendor.isOpen
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                  : 'bg-zinc-100 border-zinc-300 text-zinc-600 hover:bg-zinc-200'
              }`}
            >
              {activeVendor.isOpen ? 'Ready for Instant Delivery' : 'Shop Closed'}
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
              <div className="bg-white rounded-2xl border border-zinc-200 p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-bold text-[#0B2A6B] truncate">
                      {activeVendor.name}
                    </h2>
                    <p className="text-xs text-zinc-500 flex items-center gap-1.5 mt-0.5 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      {activeVendor.address}, {activeVendor.city} ({activeVendor.pinCode})
                    </p>
                  </div>
                </div>
                <div className="text-xs text-zinc-600 font-mono tabular-nums">
                  Prep ~{activeVendor.prepTimeMinutes ?? 5}m · Balinki Pickup Radius {activeVendor.expressRadiusKm} km
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-zinc-200 p-5">
                  <p className="text-xs font-medium text-zinc-500">Item Sales</p>
                  <p className="font-mono tabular-nums text-2xl font-bold text-[#0B2A6B] mt-1">
                    {formatINR(stats.revenue)}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-zinc-200 p-5">
                  <p className="text-xs font-medium text-zinc-500">New Orders to Pack</p>
                  <p className="font-mono tabular-nums text-2xl font-bold text-[#F97316] mt-1">
                    {stats.newOrders.length}
                  </p>
                  <p className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                    {stats.readyForPickup.length} ready for pickup
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-zinc-200 p-5">
                  <p className="text-xs font-medium text-zinc-500">Listed Products</p>
                  <p className="font-mono tabular-nums text-2xl font-bold text-[#0B2A6B] mt-1">
                    {stats.availableCount} / {inventoryRows.length}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-zinc-200 p-5">
                  <p className="text-xs font-medium text-zinc-500">Low Stock Items</p>
                  <p className="font-mono tabular-nums text-2xl font-bold text-[#0B2A6B] mt-1">
                    {stats.lowStock}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-[#0B2A6B]">
                    Incoming Orders for {activeVendor.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs font-bold text-[#F97316] hover:underline"
                  >
                    Open Pickup Queue
                  </button>
                </div>
                {vendorOrders.length === 0 ? (
                  <p className="text-sm text-zinc-500 text-center py-10">
                    Orders placed for your shop appear here immediately. Pack the items and mark Ready for Pickup so a Balinki delivery partner can collect them.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-100 text-zinc-500">
                          <th className="py-3 px-6">Order</th>
                          <th className="py-3 px-4">Items</th>
                          <th className="py-3 px-4">Balinki Delivery Partner</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-6 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {vendorOrders.slice(0, 6).map((order) => (
                          <tr key={order.id} className="hover:bg-zinc-50/70">
                            <td className="py-3.5 px-6 font-mono font-bold text-[#0B2A6B] whitespace-nowrap">
                              {order.orderNumber}
                            </td>
                            <td className="py-3.5 px-4 max-w-[200px] truncate text-zinc-700">
                              {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                            </td>
                            <td className="py-3.5 px-4 text-zinc-700 whitespace-nowrap">
                              {order.riderName
                                ? `${order.riderName} (${getRiderStageLabel(order.riderStage, order.status)})`
                                : 'Balinki assigning rider'}
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-[#0B2A6B] whitespace-nowrap">
                              {order.status === 'Packed' ? 'Ready for Pickup' : order.status}
                            </td>
                            <td className="py-3.5 px-6 text-right whitespace-nowrap">
                              {order.status === 'Order Placed' ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onUpdateOrderStatus(order.id, 'Packed');
                                    flash(`${order.orderNumber} marked Ready for Pickup!`);
                                  }}
                                  className="h-7 px-3 rounded-lg bg-[#F97316] text-white text-[11px] font-bold hover:bg-[#EA580C]"
                                >
                                  Ready for Pickup
                                </button>
                              ) : (
                                <span className="text-[11px] text-zinc-400">—</span>
                              )}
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

          {/* PICKUP ORDERS TAB (NO RIDER ASSIGNMENT BY SHOP — BALINKI HANDLES DELIVERY) */}
          {tab === 'orders' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-xs text-[#0B2A6B] flex items-center gap-2.5">
                <Bike className="w-4 h-4 text-[#F97316] shrink-0" />
                <span>
                  Pack incoming orders and click <strong>Mark Ready for Pickup</strong>. Balinki Dispatch assigns a delivery partner to pick up from your shop and deliver to the customer.
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'Order Placed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'] as const).map(
                  (filter) => (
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
                      {filter === 'all'
                        ? 'All Shop Orders'
                        : filter === 'Packed'
                        ? 'Ready for Pickup'
                        : filter}
                    </button>
                  )
                )}
              </div>

              <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
                {filteredOrders.length === 0 ? (
                  <p className="text-sm text-zinc-500 text-center py-14">
                    No orders match this filter for {activeVendor.name}.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-100 text-zinc-500">
                          <th className="py-3.5 px-5">Order / Items</th>
                          <th className="py-3.5 px-4">Customer</th>
                          <th className="py-3.5 px-4 text-right">Order Value</th>
                          <th className="py-3.5 px-4">Balinki Delivery Partner</th>
                          <th className="py-3.5 px-5 text-right">Shop Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {filteredOrders.map((order) => (
                          <tr key={order.id} className="hover:bg-zinc-50/70 align-top">
                            <td className="py-4 px-5">
                              <p className="font-mono font-bold text-[#0B2A6B]">{order.orderNumber}</p>
                              <ul className="text-[11px] text-zinc-600 mt-1 space-y-0.5">
                                {order.items.map((i, idx) => (
                                  <li key={`${i.productId}-${idx}`}>
                                    <span className="font-mono font-bold">{i.quantity}×</span> {i.name}
                                  </li>
                                ))}
                              </ul>
                            </td>
                            <td className="py-4 px-4 max-w-[220px]">
                              <p className="font-semibold text-zinc-900">{order.customerName}</p>
                              <p className="text-[11px] text-zinc-500 mt-0.5">
                                {order.deliveryMode === 'express' ? 'Express Pickup' : 'Standard'} · {order.distanceKm.toFixed(1)} km
                              </p>
                            </td>
                            <td className="py-4 px-4 text-right whitespace-nowrap">
                              <p className="font-mono tabular-nums font-bold text-[#0B2A6B]">
                                {formatINR(order.itemTotal)}
                              </p>
                              <p className="text-[11px] text-zinc-500">{order.paymentMethod}</p>
                            </td>
                            <td className="py-4 px-4">
                              {order.riderName ? (
                                <div>
                                  <p className="font-bold text-[#0B2A6B]">{order.riderName}</p>
                                  <p className="text-[11px] text-zinc-500 font-mono">
                                    {order.riderPhone}
                                  </p>
                                  <p className="text-[11px] font-semibold text-[#EA580C] mt-0.5">
                                    {getRiderStageLabel(order.riderStage, order.status)}
                                  </p>
                                </div>
                              ) : (
                                <p className="text-[11px] text-zinc-500">
                                  Waiting for Balinki Admin to assign pickup rider
                                </p>
                              )}
                            </td>
                            <td className="py-4 px-5 text-right whitespace-nowrap">
                              {order.status === 'Order Placed' ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onUpdateOrderStatus(order.id, 'Packed');
                                    flash(`${order.orderNumber} ready for Balinki rider pickup.`);
                                  }}
                                  className="h-9 px-3.5 rounded-lg bg-[#F97316] text-white text-xs font-bold hover:bg-[#EA580C]"
                                >
                                  Mark Ready for Pickup
                                </button>
                              ) : (
                                <span
                                  className={`text-xs font-bold ${
                                    order.status === 'Delivered'
                                      ? 'text-emerald-700'
                                      : order.status === 'Cancelled'
                                      ? 'text-red-600'
                                      : 'text-[#0B2A6B]'
                                  }`}
                                >
                                  {order.status === 'Packed' ? 'Ready for Pickup' : order.status}
                                </span>
                              )}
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

          {/* MY INVENTORY TAB */}
          {tab === 'inventory' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(['all', 'available', 'hidden', 'low', 'custom'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setInvFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                        invFilter === f
                          ? 'bg-[#0B2A6B] border-[#0B2A6B] text-white'
                          : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      {f === 'all'
                        ? `All (${inventoryRows.length})`
                        : f === 'available'
                        ? 'Listed'
                        : f === 'hidden'
                        ? 'Hidden'
                        : f === 'low'
                        ? 'Low Stock'
                        : 'Shop-Only'}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-56">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={invSearch}
                      onChange={(e) => setInvSearch(e.target.value)}
                      placeholder="Search inventory..."
                      className="w-full h-9 pl-8 pr-7 rounded-lg bg-white border border-zinc-200 text-xs focus:outline-none focus:border-[#F97316]"
                    />
                    {invSearch && (
                      <button
                        type="button"
                        onClick={() => setInvSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCustomForm((prev) => !prev)}
                    className="h-9 px-3.5 rounded-lg bg-[#F97316] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#EA580C] whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Shop Item
                  </button>
                </div>
              </div>

              {showCustomForm && (
                <form
                  onSubmit={submitCustomProduct}
                  className="bg-white rounded-2xl border border-orange-200 p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#0B2A6B]">
                      Add Product Exclusive to {activeVendor.name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowCustomForm(false)}
                      className="text-xs text-zinc-500 hover:text-zinc-900"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">Product Name</label>
                      <input
                        type="text"
                        required
                        value={cName}
                        onChange={(e) => setCName(e.target.value)}
                        placeholder="e.g., Exclusive Gift Combo Pack"
                        className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">Pack / Size</label>
                      <input
                        type="text"
                        value={cPack}
                        onChange={(e) => setCPack(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">Stock Qty</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={cStock}
                        onChange={(e) => setCStock(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">MRP (₹)</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={cMrp}
                        onChange={(e) => setCMrp(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">Selling Price (₹)</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={cPrice}
                        onChange={(e) => setCPrice(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">Image URL or Upload</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={cImageUrl}
                          onChange={(e) => setCImageUrl(e.target.value)}
                          placeholder="Optional image URL"
                          className="flex-1 h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                        />
                        <label className="h-9 px-3 rounded-lg border border-zinc-300 bg-zinc-50 flex items-center text-xs cursor-pointer hover:bg-zinc-100 shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleCustomImageUpload(e.target.files?.[0])}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={cDesc}
                    onChange={(e) => setCDesc(e.target.value)}
                    placeholder="Short product description"
                    className="w-full h-9 px-3 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((c) => {
                      const selected = cCats.includes(c.slug);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleCustomCat(c.slug)}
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
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="h-9 px-5 rounded-lg bg-[#F97316] text-white text-xs font-bold hover:bg-[#EA580C]"
                    >
                      Save Shop Product
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-100 text-zinc-500">
                        <th className="py-3 px-5">Product</th>
                        <th className="py-3 px-3">MRP (₹)</th>
                        <th className="py-3 px-3">Price (₹)</th>
                        <th className="py-3 px-3">Stock</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {filteredInventory.map((row) => {
                        const d = getDraft(row.inv);
                        const dirty = isRowDirty(row.inv);
                        return (
                          <tr key={row.inv.id} className="hover:bg-zinc-50/70">
                            <td className="py-3 px-5">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-9 rounded-md overflow-hidden bg-zinc-100 shrink-0">
                                  <ProductVisual
                                    imageUrl={row.imageUrl}
                                    artworkKey={row.artworkKey}
                                    name={row.name}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#0B2A6B] truncate max-w-[200px]">
                                    {row.name}
                                  </p>
                                  <p className="text-[11px] text-zinc-500">
                                    {row.packSize}
                                    {row.isCustom ? ' · Shop-only' : ''}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <input
                                type="number"
                                min={0}
                                value={d.mrp}
                                onChange={(e) => setDraftField(row.inv, 'mrp', e.target.value)}
                                className="w-20 h-8 px-2 rounded-lg border border-zinc-300 font-mono tabular-nums text-xs focus:outline-none focus:border-[#F97316]"
                              />
                            </td>
                            <td className="py-3 px-3">
                              <input
                                type="number"
                                min={0}
                                value={d.price}
                                onChange={(e) => setDraftField(row.inv, 'price', e.target.value)}
                                className="w-20 h-8 px-2 rounded-lg border border-zinc-300 font-mono tabular-nums text-xs font-bold text-[#0B2A6B] focus:outline-none focus:border-[#F97316]"
                              />
                            </td>
                            <td className="py-3 px-3">
                              <input
                                type="number"
                                min={0}
                                value={d.stock}
                                onChange={(e) => setDraftField(row.inv, 'stock', e.target.value)}
                                className="w-16 h-8 px-2 rounded-lg border border-zinc-300 font-mono tabular-nums text-xs focus:outline-none focus:border-[#F97316]"
                              />
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={async () => {
                                  await onUpdateInventoryItem({
                                    ...row.inv,
                                    available: !row.inv.available,
                                    updatedAt: new Date().toISOString(),
                                  });
                                  flash(
                                    `${row.name} ${row.inv.available ? 'hidden from' : 'listed in'} shop`
                                  );
                                }}
                                className={`h-7 px-2.5 rounded-lg text-[11px] font-bold border transition-colors ${
                                  row.inv.available
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                    : 'bg-zinc-100 border-zinc-300 text-zinc-500'
                                }`}
                              >
                                {row.inv.available ? 'Listed' : 'Hidden'}
                              </button>
                            </td>
                            <td className="py-3 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {dirty && (
                                  <button
                                    type="button"
                                    onClick={() => saveRow(row.inv, row.name)}
                                    className="h-7 px-2.5 rounded-lg bg-[#F97316] text-white text-[11px] font-bold hover:bg-[#EA580C]"
                                  >
                                    Save
                                  </button>
                                )}
                                {row.isCustom && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await onDeleteCustomProduct(row.inv.id);
                                      flash('Product removed.');
                                    }}
                                    className="p-1.5 text-zinc-400 hover:text-red-600"
                                    aria-label={`Delete ${row.name}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SHOP SETTINGS TAB */}
          {tab === 'settings' && storeForm && (
            <form
              onSubmit={submitSettings}
              className="bg-white rounded-2xl border border-zinc-200 p-6 max-w-2xl space-y-5"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-[#0B2A6B]">
                  Shop Profile &amp; Pickup Details
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Balinki delivery partners navigate to your pickup address &amp; coordinates when orders arrive.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Shop Name</label>
                  <input
                    type="text"
                    required
                    value={storeForm.name}
                    onChange={(e) => setStoreForm({ ...storeForm, name: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Category</label>
                  <select
                    value={storeForm.shopCategory ?? SHOP_CATEGORIES[0]}
                    onChange={(e) => setStoreForm({ ...storeForm, shopCategory: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm bg-white focus:outline-none focus:border-[#F97316]"
                  >
                    {SHOP_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Owner Name</label>
                  <input
                    type="text"
                    required
                    value={storeForm.ownerName}
                    onChange={(e) => setStoreForm({ ...storeForm, ownerName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={storeForm.phone}
                    onChange={(e) =>
                      setStoreForm({
                        ...storeForm,
                        phone: e.target.value.replace(/\D/g, '').slice(0, 10),
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm font-mono focus:outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Description</label>
                <input
                  type="text"
                  value={storeForm.description ?? ''}
                  onChange={(e) => setStoreForm({ ...storeForm, description: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#F97316]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Pickup Address</label>
                <input
                  type="text"
                  value={storeForm.address}
                  onChange={(e) => setStoreForm({ ...storeForm, address: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#F97316]"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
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
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Prep (min)</label>
                  <input
                    type="number"
                    min={2}
                    max={60}
                    value={storeForm.prepTimeMinutes ?? 5}
                    onChange={(e) =>
                      setStoreForm({ ...storeForm, prepTimeMinutes: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm font-mono focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Access PIN</label>
                  <input
                    type="text"
                    maxLength={8}
                    value={storeForm.accessPin}
                    onChange={(e) => setStoreForm({ ...storeForm, accessPin: e.target.value.trim() })}
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm font-mono focus:outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={storeForm.isOpen}
                  onChange={(e) =>
                    setStoreForm({
                      ...storeForm,
                      isOpen: e.target.checked,
                      readyForInstantDelivery: e.target.checked,
                    })
                  }
                  className="rounded border-zinc-300 text-[#F97316] focus:ring-[#F97316]"
                />
                Shop is Open &amp; Ready for Instant Delivery pickup
              </label>
              <button
                type="submit"
                className="h-10 px-6 rounded-xl bg-[#F97316] text-white text-sm font-bold hover:bg-[#EA580C] transition-colors"
              >
                Save Shop Settings
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
};
