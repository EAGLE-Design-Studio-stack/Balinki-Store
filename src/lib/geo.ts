import type { DeliveryMode, SelectedLocation, StoreSettings } from '../types';

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export interface DeliveryQuote {
  distanceKm: number;
  mode: DeliveryMode;
  isExpress: boolean;
  etaLabel: string;
  etaMinutes: number;
  deliveryFee: number;
  freeDeliveryShortfall: number;
  notice: string;
}

export function calculateDeliveryQuote(
  userLat: number,
  userLng: number,
  settings: StoreSettings,
  itemTotal: number
): DeliveryQuote {
  const distanceKm = haversineDistanceKm(settings.lat, settings.lng, userLat, userLng);
  const isExpress = distanceKm <= settings.expressRadiusKm;
  const mode: DeliveryMode = isExpress ? 'express' : 'standard';

  const freeDeliveryShortfall = Math.max(0, settings.freeDeliveryAbove - itemTotal);
  const qualifiesFree = itemTotal >= settings.freeDeliveryAbove && itemTotal > 0;
  const baseFee = isExpress ? settings.expressFee : settings.standardFee;
  const deliveryFee = itemTotal === 0 || qualifiesFree ? 0 : baseFee;

  if (isExpress) {
    return {
      distanceKm,
      mode,
      isExpress: true,
      etaLabel: `Delivery in ${settings.expressDeliveryMinutes} mins`,
      etaMinutes: settings.expressDeliveryMinutes,
      deliveryFee,
      freeDeliveryShortfall,
      notice: `You are ${distanceKm.toFixed(1)} km from our Durga Mandap Road store — within the ${settings.expressRadiusKm} km Express zone.`,
    };
  }

  return {
    distanceKm,
    mode,
    isExpress: false,
    etaLabel: settings.standardEtaText,
    etaMinutes: 1440,
    deliveryFee,
    freeDeliveryShortfall,
    notice: `You are ${distanceKm.toFixed(1)} km away (outside the ${settings.expressRadiusKm} km Express zone). Standard delivery applies.`,
  };
}

export const PRESET_LOCATIONS: SelectedLocation[] = [
  {
    label: 'Durga Mandap Road, Sariya',
    addressText: 'Durga Mandap Road, Near Chowk, Sariya, Giridih',
    pinCode: '825320',
    lat: 24.1675,
    lng: 85.8572,
    source: 'preset',
  },
  {
    label: 'Sariya Railway Station',
    addressText: 'Hazaribagh Road Station Colony, Sariya, Giridih',
    pinCode: '825320',
    lat: 24.1728,
    lng: 85.8648,
    source: 'preset',
  },
  {
    label: 'Sariya Bazar Main Road',
    addressText: 'Main Market, Near Post Office, Sariya, Giridih',
    pinCode: '825320',
    lat: 24.1612,
    lng: 85.8491,
    source: 'preset',
  },
  {
    label: 'Bagodar Chowk (Outside Express)',
    addressText: 'GT Road, Bagodar, Giridih, Jharkhand',
    pinCode: '825322',
    lat: 24.0844,
    lng: 85.8396,
    source: 'preset',
  },
  {
    label: 'Giridih Town (Standard)',
    addressText: 'Station Road, Makatpur, Giridih, Jharkhand',
    pinCode: '815301',
    lat: 24.1913,
    lng: 86.3005,
    source: 'preset',
  },
];

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function getDiscountPercent(mrp: number, price: number): number {
  if (mrp <= price || mrp <= 0) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}
