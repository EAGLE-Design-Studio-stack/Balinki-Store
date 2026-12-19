import type {
  Banner,
  CartItem,
  Category,
  CustomerRecord,
  Order,
  Product,
  Rider,
  RiderApplication,
  SelectedLocation,
  StoreSettings,
  UserAddress,
  UserProfile,
  VendorInventoryItem,
  VendorStore,
} from '../types';

const KEYS = {
  settings: 'balinki_settings_v1',
  categories: 'balinki_categories_v1',
  banners: 'balinki_banners_v2',
  products: 'balinki_products_v2',
  catalogVersion: 'balinki_catalog_version_v1',
  cart: 'balinki_cart_v1',
  location: 'balinki_location_v1',
  otpProfile: 'balinki_otp_profile_v1',
  addresses: 'balinki_addresses_v1',
  orders: 'balinki_orders_v1',
  riders: 'balinki_riders_v1',
  riderApplications: 'balinki_rider_apps_v1',
  customers: 'balinki_customers_v1',
  vendors: 'balinki_vendors_v1',
  vendorInventory: 'balinki_vendor_inventory_v2',
  activeVendorId: 'balinki_active_vendor_v1',
  vendorSessionId: 'balinki_vendor_session_v1',
  riderSessionId: 'balinki_rider_session_v1',
  adminSession: 'balinki_admin_session_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues safely
  }
}

export const CURRENT_CATALOG_VERSION = 2;

export const storage = {
  loadCatalogVersion: () => readJson<number>(KEYS.catalogVersion, 0),
  saveCatalogVersion: (value: number) => writeJson(KEYS.catalogVersion, value),

  loadSettings: (fallback: StoreSettings) => readJson<StoreSettings>(KEYS.settings, fallback),
  saveSettings: (value: StoreSettings) => writeJson(KEYS.settings, value),

  loadCategories: (fallback: Category[]) => readJson<Category[]>(KEYS.categories, fallback),
  saveCategories: (value: Category[]) => writeJson(KEYS.categories, value),

  loadBanners: (fallback: Banner[]) => readJson<Banner[]>(KEYS.banners, fallback),
  saveBanners: (value: Banner[]) => writeJson(KEYS.banners, value),

  loadProducts: (fallback: Product[]) => readJson<Product[]>(KEYS.products, fallback),
  saveProducts: (value: Product[]) => writeJson(KEYS.products, value),

  loadCart: () => readJson<CartItem[]>(KEYS.cart, []),
  saveCart: (value: CartItem[]) => writeJson(KEYS.cart, value),

  loadLocation: (fallback: SelectedLocation) => readJson<SelectedLocation>(KEYS.location, fallback),
  saveLocation: (value: SelectedLocation) => writeJson(KEYS.location, value),

  loadOtpProfile: () => readJson<UserProfile | null>(KEYS.otpProfile, null),
  saveOtpProfile: (value: UserProfile | null) => writeJson(KEYS.otpProfile, value),

  loadAddresses: () => readJson<UserAddress[]>(KEYS.addresses, []),
  saveAddresses: (value: UserAddress[]) => writeJson(KEYS.addresses, value),

  loadOrders: () => readJson<Order[]>(KEYS.orders, []),
  saveOrders: (value: Order[]) => writeJson(KEYS.orders, value),

  loadCustomers: () => readJson<CustomerRecord[]>(KEYS.customers, []),
  saveCustomers: (value: CustomerRecord[]) => writeJson(KEYS.customers, value),

  loadRiders: (fallback: Rider[]) => readJson<Rider[]>(KEYS.riders, fallback),
  saveRiders: (value: Rider[]) => writeJson(KEYS.riders, value),

  loadRiderApplications: () => readJson<RiderApplication[]>(KEYS.riderApplications, []),
  saveRiderApplications: (value: RiderApplication[]) => writeJson(KEYS.riderApplications, value),

  loadVendors: (fallback: VendorStore[]) => readJson<VendorStore[]>(KEYS.vendors, fallback),
  saveVendors: (value: VendorStore[]) => writeJson(KEYS.vendors, value),

  loadVendorInventory: (fallback: VendorInventoryItem[]) =>
    readJson<VendorInventoryItem[]>(KEYS.vendorInventory, fallback),
  saveVendorInventory: (value: VendorInventoryItem[]) => writeJson(KEYS.vendorInventory, value),

  loadActiveVendorId: (fallback: string) => readJson<string>(KEYS.activeVendorId, fallback),
  saveActiveVendorId: (value: string) => writeJson(KEYS.activeVendorId, value),

  loadVendorSessionId: () => readJson<string | null>(KEYS.vendorSessionId, null),
  saveVendorSessionId: (value: string | null) => writeJson(KEYS.vendorSessionId, value),

  loadRiderSessionId: () => readJson<string | null>(KEYS.riderSessionId, null),
  saveRiderSessionId: (value: string | null) => writeJson(KEYS.riderSessionId, value),

  loadAdminSession: () => readJson<boolean>(KEYS.adminSession, false),
  saveAdminSession: (value: boolean) => writeJson(KEYS.adminSession, value),
};

export function sanitizeId(input: string, prefix = 'item'): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || `${prefix}-${Date.now()}`;
}
