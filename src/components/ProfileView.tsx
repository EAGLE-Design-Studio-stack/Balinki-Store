import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  LocateFixed,
  LogOut,
  MapPin,
  Plus,
  Trash2,
  Truck,
} from 'lucide-react';
import type { Order, SelectedLocation, StoreSettings, UserAddress, UserProfile } from '../types';
import { formatINR, haversineDistanceKm } from '../lib/geo';

interface ProfileViewProps {
  profile: UserProfile | null;
  addresses: UserAddress[];
  orders: Order[];
  settings: StoreSettings;
  onBackToStore: () => void;
  onOpenAuthModal: () => void;
  onSaveProfile: (fullName: string, phone: string) => Promise<void>;
  onAddAddress: (addr: Omit<UserAddress, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  onDeleteAddress: (id: string) => Promise<void>;
  onUseAddressForDelivery: (loc: SelectedLocation) => void;
  onTrackOrder: (orderId: string) => void;
  onLogout: () => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  addresses,
  orders,
  settings,
  onBackToStore,
  onOpenAuthModal,
  onSaveProfile,
  onAddAddress,
  onDeleteAddress,
  onUseAddressForDelivery,
  onTrackOrder,
  onLogout,
}) => {
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [savedMsg, setSavedMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrCity, setAddrCity] = useState('Sariya, Giridih');
  const [addrPin, setAddrPin] = useState('825320');
  const [addrLat, setAddrLat] = useState<number>(settings.lat);
  const [addrLng, setAddrLng] = useState<number>(settings.lng);
  const [addrError, setAddrError] = useState('');

  useEffect(() => {
    setFullName(profile?.fullName ?? '');
    setPhone(profile?.phone ?? '');
  }, [profile]);

  if (!profile) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0B2A6B]">Sign in to manage your account</h1>
        <p className="text-sm text-zinc-500 mt-2">
          Save delivery addresses, edit your contact info, and view active or past orders.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="px-6 py-2.5 rounded-lg bg-[#F97316] text-white text-sm font-semibold hover:bg-[#EA580C]"
          >
            Login with OTP / Google
          </button>
          <button
            type="button"
            onClick={onBackToStore}
            className="px-5 py-2.5 rounded-lg border border-zinc-200 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Back to Store
          </button>
        </div>
      </div>
    );
  }

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await onSaveProfile(fullName.trim(), phone.replace(/\D/g, '').slice(0, 10));
      setSavedMsg('Profile saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleTagGps = () => {
    if (!navigator.geolocation) {
      setAddrError('GPS is unavailable on this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setAddrLat(pos.coords.latitude);
        setAddrLng(pos.coords.longitude);
        setAddrError('');
      },
      () => setAddrError('Could not read GPS coordinates. Using Sariya default tag.')
    );
  };

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrError('');
    if (addrLine1.trim().length < 4) {
      setAddrError('Enter your house/street address.');
      return;
    }
    if (!/^\d{6}$/.test(addrPin.trim())) {
      setAddrError('Enter a valid 6-digit PIN code.');
      return;
    }
    await onAddAddress({
      label: addrLabel.trim() || 'Home',
      fullName: fullName.trim() || profile.fullName || 'Customer',
      phone: phone.replace(/\D/g, '').slice(0, 10) || profile.phone || '9876543210',
      line1: addrLine1.trim(),
      landmark: addrLandmark.trim(),
      city: addrCity.trim() || 'Sariya, Giridih',
      pinCode: addrPin.trim(),
      lat: addrLat,
      lng: addrLng,
      isDefault: addresses.length === 0,
    });
    setAddrLine1('');
    setAddrLandmark('');
    setShowAddrForm(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-[#0B2A6B]"
          >
            <ArrowLeft className="w-4 h-4" />
            Store
          </button>
          <span className="text-zinc-300">/</span>
          <h1 className="font-display text-xl font-bold text-[#0B2A6B]">Your Profile</h1>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Form */}
        <section className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B2A6B]">Account Details</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {profile.authMode === 'firebase' ? `Cloud synced · ${profile.email || 'Google Account'}` : 'OTP verified on this device'}
            </p>
          </div>
          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Phone Number</label>
              <input
                type="tel"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit mobile number"
                className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm font-mono focus:outline-none focus:border-emerald-600"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full h-10 rounded-lg bg-[#F97316] text-white text-sm font-semibold hover:bg-[#EA580C] disabled:opacity-60 transition-colors"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            {savedMsg && (
              <p className="text-xs text-emerald-700 font-medium flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                {savedMsg}
              </p>
            )}
          </form>
        </section>

        {/* Saved Addresses */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-zinc-200 p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-[#0B2A6B]">Saved Delivery Addresses</h2>
            <button
              type="button"
              onClick={() => setShowAddrForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Address
            </button>
          </div>

          {showAddrForm && (
            <form onSubmit={handleCreateAddress} className="rounded-xl bg-zinc-50 border border-zinc-200 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Label (Home / Shop / Office)"
                  className="h-9 px-3 rounded-lg border border-zinc-300 bg-white text-xs focus:outline-none focus:border-emerald-600"
                />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={addrPin}
                  onChange={(e) => setAddrPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-digit PIN Code"
                  className="h-9 px-3 rounded-lg border border-zinc-300 bg-white text-xs font-mono focus:outline-none focus:border-emerald-600"
                />
              </div>
              <input
                type="text"
                required
                value={addrLine1}
                onChange={(e) => setAddrLine1(e.target.value)}
                placeholder="House No., Road, Area"
                className="w-full h-9 px-3 rounded-lg border border-zinc-300 bg-white text-xs focus:outline-none focus:border-emerald-600"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={addrLandmark}
                  onChange={(e) => setAddrLandmark(e.target.value)}
                  placeholder="Landmark (optional)"
                  className="h-9 px-3 rounded-lg border border-zinc-300 bg-white text-xs focus:outline-none focus:border-emerald-600"
                />
                <input
                  type="text"
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="City, District"
                  className="h-9 px-3 rounded-lg border border-zinc-300 bg-white text-xs focus:outline-none focus:border-emerald-600"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleTagGps}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:underline"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  Tag GPS ({addrLat.toFixed(4)}, {addrLng.toFixed(4)})
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddrForm(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-600 hover:bg-zinc-200/70"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-[#F97316] text-white text-xs font-semibold hover:bg-[#EA580C]"
                  >
                    Save Address
                  </button>
                </div>
              </div>
              {addrError && <p className="text-xs text-red-700">{addrError}</p>}
            </form>
          )}

          {addresses.length === 0 ? (
            <p className="text-sm text-zinc-500 py-6 text-center">
              No saved addresses yet. Add one with a PIN code and GPS tag for faster checkout.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {addresses.map((addr) => {
                const km = haversineDistanceKm(
                  settings.lat,
                  settings.lng,
                  addr.lat ?? settings.lat,
                  addr.lng ?? settings.lng
                );
                const express = km <= settings.expressRadiusKm;
                return (
                  <div
                    key={addr.id}
                    className="rounded-xl border border-zinc-200 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#0B2A6B] flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                          {addr.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteAddress(addr.id)}
                          className="text-zinc-400 hover:text-red-600 p-1"
                          aria-label={`Delete ${addr.label} address`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-zinc-600 mt-1">
                        {addr.line1}
                        {addr.landmark ? `, ${addr.landmark}` : ''}, {addr.city} - {addr.pinCode}
                      </p>
                      <p className="text-[11px] font-medium mt-1.5 text-zinc-500 font-mono tabular-nums">
                        {km.toFixed(1)} km · {express ? 'Express 10-min zone' : 'Standard zone'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onUseAddressForDelivery({
                          label: addr.label,
                          addressText: `${addr.line1}, ${addr.city} - ${addr.pinCode}`,
                          pinCode: addr.pinCode,
                          lat: addr.lat ?? settings.lat,
                          lng: addr.lng ?? settings.lng,
                          source: 'address',
                        });
                        onBackToStore();
                      }}
                      className="text-left text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      Deliver here
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Orders History */}
      <section className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-100">
          <h2 className="font-display text-lg font-bold text-zinc-900">Active &amp; Past Orders</h2>
        </div>
        {orders.length === 0 ? (
          <p className="text-sm text-zinc-500 text-center py-10">You have not placed any orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-100 text-xs text-zinc-500 font-medium">
                  <th className="py-3 px-6">Order</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-zinc-50/70">
                    <td className="py-3.5 px-6 font-mono font-semibold text-zinc-900 text-xs whitespace-nowrap">
                      <p>{order.orderNumber}</p>
                      {order.deliveryOtp && order.status !== 'Delivered' && order.status !== 'Cancelled' && (
                        <p className="text-[10px] font-bold text-[#EA580C] mt-0.5">
                          OTP: <span className="tracking-widest">{order.deliveryOtp}</span>
                        </p>
                      )}
                      {order.otpVerified && order.status === 'Delivered' && (
                        <p className="text-[10px] font-semibold text-emerald-700 mt-0.5">
                          OTP Verified
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-zinc-600 max-w-[240px] truncate">
                      {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-zinc-700 whitespace-nowrap">
                      {order.deliveryMode === 'express' ? 'Express 10-min' : 'Standard'}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                      <span
                        className={
                          order.status === 'Delivered'
                            ? 'text-emerald-700'
                            : order.status === 'Cancelled'
                            ? 'text-red-600'
                            : 'text-zinc-900'
                        }
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-zinc-900 text-xs whitespace-nowrap">
                      {formatINR(order.grandTotal)}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onTrackOrder(order.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        Track
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
