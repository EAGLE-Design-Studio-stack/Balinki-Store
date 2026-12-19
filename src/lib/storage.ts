import type {
  Banner,
  CartItem,
  Category,
  Order,
  Product,
  Rider,
  SelectedLocation,
  StoreSettings,
  UserAddress,
  UserProfile,
} from '../types';

const KEYS = {
  settings: 'balinki_settings_v1',
  categories: 'balinki_categories_v1',
  banners: 'balinki_banners_v1',
  products: 'balinki_products_v1',
  cart: 'balinki_cart_v1',
  location: 'balinki_location_v1',
  otpProfile: 'balinki_otp_profile_v1',
  addresses: 'balinki_addresses_v1',
  orders: 'balinki_orders_v1',
  riders: 'balinki_riders_v1',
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

export const storage = {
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

  loadRiders: (fallback: Rider[]) => readJson<Rider[]>(KEYS.riders, fallback),
  saveRiders: (value: Rider[]) => writeJson(KEYS.riders, value),
};

export function sanitizeId(input: string, prefix = 'item'): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || `${prefix}-${Date.now()}`;
}
