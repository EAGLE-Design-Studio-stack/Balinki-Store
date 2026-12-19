import React from 'react';
import {
  ChevronDown,
  MapPin,
  Search,
  ShoppingBag,
  Truck,
  User,
  X,
} from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/seedData';
import type { AppView, SelectedLocation, UserProfile } from '../types';
import type { DeliveryQuote } from '../lib/geo';
import { formatINR } from '../lib/geo';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  location: SelectedLocation;
  deliveryQuote: DeliveryQuote;
  onOpenLocationModal: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  userProfile: UserProfile | null;
  onOpenAuthModal: () => void;
  cartCount: number;
  cartTotal: number;
  onOpenCart: () => void;
  activeOrderCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigate,
  location,
  deliveryQuote,
  onOpenLocationModal,
  searchQuery,
  onSearchChange,
  userProfile,
  onOpenAuthModal,
  cartCount,
  cartTotal,
  onOpenCart,
  activeOrderCount,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-orange-200/70 shadow-[0_1px_12px_rgba(11,42,107,0.04)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="h-[68px] flex items-center justify-between gap-3 md:gap-6">
          {/* Logo + Location Trigger */}
          <div className="flex items-center gap-3.5 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('store')}
              className="flex items-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] rounded-lg py-0.5"
              aria-label="Balinki Stationery and Gift Shop Home"
            >
              <img
                src={BRAND_LOGO_URL}
                alt="Balinki Stationery and Gift Shop"
                className="h-11 sm:h-12 w-auto object-contain"
              />
            </button>

            <span className="hidden sm:block h-7 w-px bg-orange-200/80 shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={onOpenLocationModal}
              className="hidden sm:flex items-center gap-2 text-left group min-w-0 max-w-[230px] rounded-lg px-2 py-1 hover:bg-orange-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
              aria-label="Select delivery location"
            >
              <MapPin
                className={`w-4 h-4 shrink-0 ${
                  deliveryQuote.isExpress ? 'text-[#F97316]' : 'text-[#0B2A6B]'
                }`}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-xs font-bold text-[#0B2A6B] whitespace-nowrap">
                  <span className="truncate">{deliveryQuote.etaLabel}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                </div>
                <p className="text-[11px] text-zinc-500 truncate">
                  {location.label} · {deliveryQuote.distanceKm.toFixed(1)} km
                </p>
              </div>
            </button>
          </div>

          {/* Search Bar (Desktop) */}
          <div className="hidden md:flex flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-[#0B2A6B]/50 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (activeView !== 'store') onNavigate('store');
              }}
              placeholder="Search toys, gifts, teddy, stationery..."
              className="w-full h-10 pl-10 pr-9 rounded-xl bg-orange-50/70 border border-orange-200/80 focus:border-[#F97316] focus:bg-white text-sm text-[#0B2A6B] placeholder:text-zinc-500 focus:outline-none transition-colors"
              aria-label="Search products"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-[#0B2A6B]"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Customer Storefront Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeView === 'tracking'
                  ? 'bg-orange-100 text-[#C2410C]'
                  : 'text-[#0B2A6B] hover:bg-orange-50'
              }`}
            >
              <Truck className="w-4 h-4" />
              <span>Track{activeOrderCount > 0 ? ` (${activeOrderCount})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => (userProfile ? onNavigate('profile') : onOpenAuthModal())}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeView === 'profile'
                  ? 'bg-orange-100 text-[#C2410C]'
                  : 'text-[#0B2A6B] hover:bg-orange-50'
              }`}
              aria-label={userProfile ? 'Open profile' : 'Login'}
            >
              <User className="w-4 h-4" />
              <span className="hidden sm:inline max-w-[90px] truncate">
                {userProfile ? userProfile.fullName.split(' ')[0] || 'Account' : 'Login'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 h-10 px-3 sm:px-4 rounded-xl bg-[#F97316] text-white text-xs font-bold hover:bg-[#EA580C] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2A6B] focus-visible:ring-offset-2"
              aria-label={`Open cart with ${cartCount} items`}
            >
              <div className="relative flex items-center">
                <ShoppingBag className="w-4 h-4" />
                {cartCount > 0 && (
                  <span className="ml-1 font-mono tabular-nums text-xs font-bold">
                    {cartCount}
                  </span>
                )}
              </div>
              {cartCount > 0 ? (
                <span className="hidden sm:inline font-mono tabular-nums border-l border-orange-300/70 pl-2">
                  {formatINR(cartTotal)}
                </span>
              ) : (
                <span className="hidden sm:inline">Cart</span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile compact location + search bar */}
        <div className="flex sm:hidden items-center gap-2 pb-2.5">
          <button
            type="button"
            onClick={onOpenLocationModal}
            className="flex items-center gap-1 text-[11px] font-bold text-[#0B2A6B] whitespace-nowrap shrink-0 bg-orange-50 border border-orange-200/70 rounded-lg px-2 py-1.5"
          >
            <MapPin
              className={`w-3.5 h-3.5 ${
                deliveryQuote.isExpress ? 'text-[#F97316]' : 'text-[#0B2A6B]'
              }`}
            />
            <span>{deliveryQuote.isExpress ? '10 min' : 'Std'}</span>
            <ChevronDown className="w-3 h-3 text-zinc-500" />
          </button>
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#0B2A6B]/50 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (activeView !== 'store') onNavigate('store');
              }}
              placeholder="Search Balinki store..."
              className="w-full h-8 pl-8 pr-3 rounded-lg bg-orange-50/70 border border-orange-200/70 text-xs text-[#0B2A6B] placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-[#F97316]"
            />
          </div>
        </div>
      </div>
    </header>
  );
};
