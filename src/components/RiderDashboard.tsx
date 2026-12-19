import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bike,
  Check,
  CheckCircle2,
  Clock,
  KeyRound,
  LogOut,
  MapPin,
  Navigation,
  Phone,
  Play,
  ShieldCheck,
  Store,
  UserPlus,
} from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/seedData';
import type { Order, Rider, RiderApplication, RiderStage } from '../types';
import { formatINR } from '../lib/geo';
import { getRiderStageLabel, LiveRouteMap } from './LiveRouteMap';

interface RiderDashboardProps {
  riders: Rider[];
  riderApplications: RiderApplication[];
  activeRider: Rider | null;
  orders: Order[];
  onLoginRider: (riderId: string) => void;
  onLogoutRider: () => void;
  onSubmitRiderApplication: (
    app: Omit<RiderApplication, 'id' | 'status' | 'createdAt' | 'updatedAt'>
  ) => Promise<RiderApplication>;
  onBackToStore: () => void;
  onUpdateRiderLocation: (
    riderId: string,
    lat: number,
    lng: number,
    orderId?: string,
    stage?: RiderStage
  ) => Promise<void>;
  onAdvanceOrderStage: (orderId: string, nextStage: RiderStage) => Promise<void>;
  onVerifyDeliveryOtp: (orderId: string, otp: string) => Promise<{ ok: boolean; message: string }>;
}

export const RiderDashboard: React.FC<RiderDashboardProps> = ({
  riders,
  riderApplications,
  activeRider,
  orders,
  onLoginRider,
  onLogoutRider,
  onSubmitRiderApplication,
  onBackToStore,
  onUpdateRiderLocation,
  onAdvanceOrderStage,
  onVerifyDeliveryOtp,
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'signup' | 'status'>('login');
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [sharingGps, setSharingGps] = useState(false);
  const [simulatingOrderId, setSimulatingOrderId] = useState<string | null>(null);

  // OTP Verification inputs keyed by orderId
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [otpErrors, setOtpErrors] = useState<Record<string, string>>({});

  // Login by ID / Phone + PIN
  const [loginIdOrPhone, setLoginIdOrPhone] = useState('');
  const [loginPin, setLoginPin] = useState('');

  // Signup form fields
  const [appName, setAppName] = useState('');
  const [appPhone, setAppPhone] = useState('');
  const [appAddress, setAppAddress] = useState('');
  const [appAadhaar, setAppAadhaar] = useState('');
  const [appBikeNo, setAppBikeNo] = useState('');
  const [appVehicleType, setAppVehicleType] = useState('Bike');
  const [appZone, setAppZone] = useState('Sariya Bazar & Durga Mandap Rd');
  const [appPin, setAppPin] = useState('');
  const [submittedApp, setSubmittedApp] = useState<RiderApplication | null>(null);
  const [lookupPhone, setLookupPhone] = useState('');

  const flash = (msg: string) => {
    setNotice(msg);
    setErrorMsg('');
    window.setTimeout(() => setNotice(''), 3500);
  };

  // Auto-step simulation along Shop -> Customer doorstep, stopping for OTP verification
  useEffect(() => {
    if (!simulatingOrderId || !activeRider) return;
    const id = window.setInterval(() => {
      const target = orders.find((o) => o.id === simulatingOrderId);
      if (!target || target.status === 'Delivered' || target.status === 'Cancelled') {
        setSimulatingOrderId(null);
        return;
      }
      const shopLat = target.pickupLat ?? 24.1656;
      const shopLng = target.pickupLng ?? 85.8555;
      const dropLat = target.dropLat ?? shopLat + 0.008;
      const dropLng = target.dropLng ?? shopLng + 0.011;
      const curLat = target.riderLat ?? activeRider.lat ?? shopLat - 0.003;
      const curLng = target.riderLng ?? activeRider.lng ?? shopLng - 0.003;

      if (!target.riderStage || target.riderStage === 'heading_to_shop') {
        const nextLat = curLat + (shopLat - curLat) * 0.4;
        const nextLng = curLng + (shopLng - curLng) * 0.4;
        const close = Math.hypot(shopLat - nextLat, shopLng - nextLng) < 0.0008;
        onUpdateRiderLocation(
          activeRider.id,
          close ? shopLat : nextLat,
          close ? shopLng : nextLng,
          target.id,
          close ? 'at_shop' : 'heading_to_shop'
        );
      } else if (target.riderStage === 'at_shop') {
        onAdvanceOrderStage(target.id, 'out_for_delivery');
      } else if (target.riderStage === 'out_for_delivery') {
        const nextLat = curLat + (dropLat - curLat) * 0.35;
        const nextLng = curLng + (dropLng - curLng) * 0.35;
        const close = Math.hypot(dropLat - nextLat, dropLng - nextLng) < 0.0009;
        if (close) {
          onUpdateRiderLocation(activeRider.id, dropLat, dropLng, target.id, 'out_for_delivery');
          setSimulatingOrderId(null);
          flash('Reached customer doorstep! Enter customer OTP to auto-deliver.');
        } else {
          onUpdateRiderLocation(activeRider.id, nextLat, nextLng, target.id, 'out_for_delivery');
        }
      }
    }, 1800);
    return () => window.clearInterval(id);
  }, [simulatingOrderId, activeRider, orders, onUpdateRiderLocation, onAdvanceOrderStage]);

  const handleShareRealGps = (orderId?: string) => {
    if (!activeRider) return;
    if (!navigator.geolocation) {
      flash('Browser GPS is unavailable on this device.');
      return;
    }
    setSharingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await onUpdateRiderLocation(
          activeRider.id,
          pos.coords.latitude,
          pos.coords.longitude,
          orderId
        );
        setSharingGps(false);
        flash('Live GPS location shared with Customer & Admin!');
      },
      () => {
        setSharingGps(false);
        flash('Location permission denied. Use Simulate Live Move to test.');
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handleCredentialLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const key = loginIdOrPhone.trim().toUpperCase();
    const matched = riders.find(
      (r) =>
        r.phone === loginIdOrPhone.replace(/\D/g, '') ||
        (r.riderCode && r.riderCode.toUpperCase() === key) ||
        r.id.toUpperCase() === key
    );
    if (!matched) {
      const pendingApp = riderApplications.find(
        (a) => a.phone === loginIdOrPhone.replace(/\D/g, '')
      );
      if (pendingApp && pendingApp.status === 'Pending') {
        setSubmittedApp(pendingApp);
        setAuthTab('status');
        return;
      }
      setErrorMsg('No approved rider found with this Rider ID or phone number.');
      return;
    }
    if (matched.loginPin && loginPin.trim() !== matched.loginPin) {
      setErrorMsg('Incorrect 4-digit Rider PIN.');
      return;
    }
    onLoginRider(matched.id);
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const phoneDigits = appPhone.replace(/\D/g, '');
    const aadhaarDigits = appAadhaar.replace(/\D/g, '');
    if (appName.trim().length < 2) {
      setErrorMsg('Enter your full name.');
      return;
    }
    if (phoneDigits.length !== 10) {
      setErrorMsg('Enter a valid 10-digit mobile number.');
      return;
    }
    if (appAddress.trim().length < 5) {
      setErrorMsg('Enter your complete residential address.');
      return;
    }
    if (aadhaarDigits.length !== 12) {
      setErrorMsg('Enter a valid 12-digit Aadhaar number.');
      return;
    }
    if (appBikeNo.trim().length < 4) {
      setErrorMsg('Enter your Bike / Vehicle registration number.');
      return;
    }
    if (appPin.trim().length < 4) {
      setErrorMsg('Choose a 4-digit login PIN.');
      return;
    }

    const created = await onSubmitRiderApplication({
      fullName: appName.trim(),
      phone: phoneDigits,
      address: appAddress.trim(),
      aadhaarNumber: aadhaarDigits,
      bikeNumber: appBikeNo.trim().toUpperCase(),
      vehicleType: appVehicleType,
      zone: appZone.trim() || 'Sariya, Giridih',
      pin: appPin.trim().slice(0, 4),
    });
    setSubmittedApp(created);
    setLookupPhone(phoneDigits);
    setAuthTab('status');
    setAppName('');
    setAppPhone('');
    setAppAddress('');
    setAppAadhaar('');
    setAppBikeNo('');
    setAppPin('');
  };

  const handleVerifySubmit = async (orderId: string) => {
    const code = (otpInputs[orderId] ?? '').trim();
    if (code.length !== 4) {
      setOtpErrors((prev) => ({ ...prev, [orderId]: 'Enter the 4-digit customer Delivery OTP.' }));
      return;
    }
    setOtpErrors((prev) => ({ ...prev, [orderId]: '' }));
    const res = await onVerifyDeliveryOtp(orderId, code);
    if (res.ok) {
      setSimulatingOrderId(null);
      setOtpInputs((prev) => ({ ...prev, [orderId]: '' }));
      flash(res.message);
    } else {
      setOtpErrors((prev) => ({ ...prev, [orderId]: res.message }));
    }
  };

  if (!activeRider) {
    const latestLookup = lookupPhone.replace(/\D/g, '')
      ? riderApplications.find((a) => a.phone === lookupPhone.replace(/\D/g, '')) ?? submittedApp
      : submittedApp;

    return (
      <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-4 sm:p-8 text-[#0B1C3D]">
        <div className="w-full max-w-xl bg-white rounded-3xl border border-zinc-200 p-6 sm:p-8 space-y-5 shadow-sm">
          <div className="flex items-center justify-between">
            <img
              src={BRAND_LOGO_URL}
              alt="Balinki Stationery and Gift Shop"
              className="h-10 w-auto object-contain"
            />
            <span className="text-[11px] font-bold text-[#F97316] uppercase tracking-wider">
              Delivery Partner
            </span>
          </div>

          {/* Auth Tabs */}
          <div className="grid grid-cols-3 gap-1.5 bg-zinc-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setErrorMsg('');
              }}
              className={`h-9 rounded-lg transition-colors ${
                authTab === 'login' ? 'bg-[#0B2A6B] text-white' : 'text-zinc-600 hover:text-[#0B2A6B]'
              }`}
            >
              Rider Login
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('signup');
                setErrorMsg('');
              }}
              className={`h-9 rounded-lg transition-colors inline-flex items-center justify-center gap-1 ${
                authTab === 'signup' ? 'bg-[#F97316] text-white' : 'text-zinc-600 hover:text-[#0B2A6B]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Rider Signup
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('status');
                setErrorMsg('');
              }}
              className={`h-9 rounded-lg transition-colors ${
                authTab === 'status' ? 'bg-amber-600 text-white' : 'text-zinc-600 hover:text-[#0B2A6B]'
              }`}
            >
              Approval Status
            </button>
          </div>

          {authTab === 'login' && (
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-xl font-bold text-[#0B2A6B]">
                  Balinki Delivery Partner Login
                </h1>
                <p className="text-xs text-zinc-500 mt-1">
                  Enter your Admin-approved Rider ID (e.g. <span className="font-mono font-bold">RDR-101</span>) or mobile number &amp; PIN, or tap a demo rider profile below.
                </p>
              </div>

              <form onSubmit={handleCredentialLogin} className="space-y-3 bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    required
                    value={loginIdOrPhone}
                    onChange={(e) => setLoginIdOrPhone(e.target.value)}
                    placeholder="Rider ID or Phone"
                    className="sm:col-span-2 h-10 px-3 rounded-xl border border-zinc-300 bg-white text-xs font-mono focus:outline-none focus:border-[#F97316]"
                  />
                  <input
                    type="password"
                    required
                    maxLength={4}
                    value={loginPin}
                    onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="4-digit PIN"
                    className="h-10 px-3 rounded-xl border border-zinc-300 bg-white text-xs font-mono focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                {errorMsg && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {errorMsg}
                  </p>
                )}
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#0B2A6B] text-white text-xs font-bold hover:bg-[#123784] transition-colors"
                >
                  Login to Partner App
                </button>
              </form>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-zinc-500">
                  Approved Riders (Quick Open · PINs: 1111 / 2222 / 3333)
                </p>
                <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                  {riders.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onLoginRider(r.id)}
                      className="w-full text-left p-3 rounded-xl border border-zinc-200 hover:border-[#F97316] hover:bg-orange-50/40 transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center shrink-0">
                          <Bike className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#0B2A6B] truncate">
                            {r.name}{' '}
                            {r.riderCode && (
                              <span className="font-mono text-[10px] text-[#EA580C] ml-1">
                                ({r.riderCode})
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-zinc-500 truncate">
                            {r.bikeNumber || r.vehicle} · {r.phone}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#F97316] shrink-0">Open →</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {authTab === 'signup' && (
            <form onSubmit={handleSignupSubmit} className="space-y-3">
              <div>
                <h1 className="font-display text-xl font-bold text-[#0B2A6B]">
                  Join as Balinki Delivery Partner
                </h1>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Submit your details with Aadhaar &amp; Bike Number. After Admin approval, your Rider ID will be created automatically.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                    placeholder="e.g., Vikash Kumar"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={appPhone}
                    onChange={(e) => setAppPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit mobile"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Full Address *</label>
                <textarea
                  required
                  rows={2}
                  value={appAddress}
                  onChange={(e) => setAppAddress(e.target.value)}
                  placeholder="Village / Ward, Road, Sariya, Giridih, PIN"
                  className="w-full p-2.5 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                    Aadhaar Number (12 Digits) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={12}
                    value={appAadhaar}
                    onChange={(e) => setAppAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    placeholder="123456789012"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-300 text-xs font-mono tracking-wider focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-700 mb-1">
                    Bike / Vehicle Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={appBikeNo}
                    onChange={(e) => setAppBikeNo(e.target.value.toUpperCase())}
                    placeholder="e.g., JH-11-AB-1234"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-300 text-xs font-mono uppercase focus:outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Vehicle Type</label>
                  <select
                    value={appVehicleType}
                    onChange={(e) => setAppVehicleType(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl border border-zinc-300 bg-white text-xs focus:outline-none focus:border-[#F97316]"
                  >
                    <option value="Bike">Bike</option>
                    <option value="Scooter">Scooter</option>
                    <option value="EV Scooty">EV Scooty</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Preferred Zone</label>
                  <input
                    type="text"
                    value={appZone}
                    onChange={(e) => setAppZone(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-700 mb-1">Login PIN (4 digits) *</label>
                  <input
                    type="password"
                    required
                    maxLength={4}
                    value={appPin}
                    onChange={(e) => setAppPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="e.g., 4567"
                    className="w-full h-10 px-2.5 rounded-xl border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#F97316] text-white text-sm font-bold hover:bg-[#EA580C] transition-colors"
              >
                Submit Application for Approval
              </button>
            </form>
          )}

          {authTab === 'status' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0B2A6B]">
                  Check Rider Application Status
                </h2>
                <p className="text-xs text-zinc-500">
                  Enter your registered phone number to view approval status and your generated Rider ID.
                </p>
              </div>
              <input
                type="tel"
                maxLength={10}
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="Enter 10-digit mobile number"
                className="w-full h-10 px-3 rounded-xl border border-zinc-300 text-xs font-mono focus:outline-none focus:border-[#F97316]"
              />

              {latestLookup ? (
                <div
                  className={`rounded-2xl border p-5 space-y-2.5 text-xs ${
                    latestLookup.status === 'Approved'
                      ? 'bg-emerald-50 border-emerald-200'
                      : latestLookup.status === 'Rejected'
                      ? 'bg-red-50 border-red-200'
                      : 'bg-amber-50 border-amber-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#0B2A6B] flex items-center gap-1.5">
                      {latestLookup.status === 'Pending' && <Clock className="w-4 h-4 text-amber-600" />}
                      {latestLookup.status === 'Approved' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                      {latestLookup.status === 'Pending'
                        ? 'Waiting for Admin Approval'
                        : latestLookup.status === 'Approved'
                        ? 'Approved! Account Active'
                        : 'Application Rejected'}
                    </span>
                    <span className="font-mono font-bold text-[11px] uppercase px-2 py-0.5 rounded bg-white border border-zinc-200">
                      {latestLookup.status}
                    </span>
                  </div>
                  <p className="text-zinc-700">
                    Name: <strong>{latestLookup.fullName}</strong> · Phone:{' '}
                    <span className="font-mono">{latestLookup.phone}</span>
                  </p>
                  <p className="text-zinc-700">
                    Vehicle: {latestLookup.vehicleType} ({latestLookup.bikeNumber}) · Aadhaar:{' '}
                    <span className="font-mono">XXXX-XXXX-{latestLookup.aadhaarNumber.slice(-4)}</span>
                  </p>
                  {latestLookup.status === 'Pending' && (
                    <p className="text-amber-800 pt-1">
                      Balinki Admin will verify your Aadhaar &amp; Bike details shortly. Once approved, your Rider ID will be created and listed automatically.
                    </p>
                  )}
                  {latestLookup.status === 'Approved' && latestLookup.riderCode && (
                    <div className="pt-2">
                      <p className="text-emerald-800 font-bold mb-2">
                        Your Rider ID:{' '}
                        <span className="font-mono text-base bg-white px-2.5 py-0.5 rounded border border-emerald-300">
                          {latestLookup.riderCode}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          if (latestLookup.riderId) onLoginRider(latestLookup.riderId);
                        }}
                        className="h-9 px-4 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                      >
                        Open Rider App Now →
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 text-center py-6 bg-zinc-50 rounded-xl border border-dashed border-zinc-200">
                  No rider application found yet. Switch to <strong>Rider Signup</strong> to apply.
                </p>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-zinc-100 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 font-semibold text-[#0B2A6B] hover:text-[#EA580C]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Customer Store
            </button>
            <a href="#/admin" className="font-semibold text-zinc-500 hover:text-[#0B2A6B]">
              Admin Dispatch →
            </a>
          </div>
        </div>
      </div>
    );
  }

  const assignedOrders = orders.filter(
    (o) =>
      (o.riderId === activeRider.id || o.riderName === activeRider.name) &&
      o.status !== 'Delivered' &&
      o.status !== 'Cancelled'
  );
  const completedOrders = orders.filter(
    (o) =>
      (o.riderId === activeRider.id || o.riderName === activeRider.name) &&
      o.status === 'Delivered'
  );

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-[#0B1C3D]">
      <header className="sticky top-0 z-30 bg-[#0B2A6B] text-white px-4 sm:px-8 h-16 flex items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="bg-white rounded-lg px-2 py-1 hidden sm:flex items-center">
            <img src={BRAND_LOGO_URL} alt="Balinki" className="h-7 w-auto object-contain" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm sm:text-base font-bold truncate">
              {activeRider.name}
              {activeRider.riderCode ? ` · ${activeRider.riderCode}` : ''}
            </p>
            <p className="text-[11px] text-amber-300 font-mono truncate">
              {activeRider.bikeNumber || activeRider.vehicle}
              {typeof activeRider.lat === 'number' && typeof activeRider.lng === 'number'
                ? ` · GPS ${activeRider.lat.toFixed(4)}, ${activeRider.lng.toFixed(4)}`
                : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={sharingGps}
            onClick={() => handleShareRealGps(assignedOrders[0]?.id)}
            className="h-8 px-3 rounded-lg bg-[#F97316] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#EA580C] disabled:opacity-60"
          >
            <Navigation className="w-3.5 h-3.5" />
            {sharingGps ? 'Updating...' : 'Share Live GPS'}
          </button>
          <button
            type="button"
            onClick={onLogoutRider}
            className="h-8 px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold inline-flex items-center gap-1"
            aria-label="Switch rider"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 sm:p-8 space-y-6">
        {notice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            {notice}
          </div>
        )}

        <section className="space-y-4">
          <h1 className="font-display text-xl font-bold text-[#0B2A6B]">
            Active Pickups &amp; Deliveries ({assignedOrders.length})
          </h1>

          {assignedOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-zinc-200 py-14 px-6 text-center space-y-2">
              <Bike className="w-8 h-8 text-zinc-300 mx-auto" />
              <p className="text-sm font-bold text-[#0B2A6B]">No active jobs assigned yet</p>
              <p className="text-xs text-zinc-500">
                When Balinki Admin dispatches an order to you, pickup shop details and live route navigation appear here.
              </p>
            </div>
          ) : (
            assignedOrders.map((order) => {
              const stage = order.riderStage ?? 'heading_to_shop';
              const isSim = simulatingOrderId === order.id;
              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono font-bold text-[#0B2A6B] text-base">
                        {order.orderNumber} · {formatINR(order.grandTotal)} ({order.paymentMethod})
                      </p>
                      <p className="text-xs font-semibold text-[#EA580C] mt-0.5">
                        {getRiderStageLabel(stage, order.status)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSimulatingOrderId(isSim ? null : order.id)}
                      className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border ${
                        isSim
                          ? 'bg-red-50 border-red-200 text-red-700'
                          : 'bg-orange-50 border-orange-200 text-[#C2410C] hover:bg-orange-100'
                      }`}
                    >
                      <Play className="w-3 h-3" />
                      {isSim ? 'Stop Auto-Ride' : 'Simulate Live Move'}
                    </button>
                  </div>

                  {/* Pickup -> Drop Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-blue-50/70 border border-blue-200/70 p-3.5">
                      <p className="font-bold text-[#0B2A6B] flex items-center gap-1.5">
                        <Store className="w-3.5 h-3.5" /> 1. Pickup from Shop
                      </p>
                      <p className="font-semibold text-zinc-900 mt-1">
                        {order.vendorName ?? 'Partner Shop'}
                      </p>
                      <p className="text-zinc-600 mt-0.5">{order.pickupAddress ?? 'Sariya, Giridih'}</p>
                    </div>
                    <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-3.5">
                      <p className="font-bold text-emerald-800 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" /> 2. Drop to Customer
                      </p>
                      <p className="font-semibold text-zinc-900 mt-1">{order.customerName}</p>
                      <p className="text-zinc-600 mt-0.5">
                        {order.deliveryAddress}, {order.pinCode}
                      </p>
                      <p className="font-mono text-zinc-500 flex items-center gap-1 mt-1">
                        <Phone className="w-3 h-3" /> {order.customerPhone}
                      </p>
                    </div>
                  </div>

                  {/* Live Map Preview */}
                  <LiveRouteMap order={order} heightClass="h-56" />

                  {/* Step 1 & 2 Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={stage === 'at_shop' || stage === 'out_for_delivery'}
                      onClick={() => {
                        onAdvanceOrderStage(order.id, 'at_shop');
                        flash(`Marked arrived at ${order.vendorName ?? 'shop'}.`);
                      }}
                      className="h-10 rounded-xl border border-[#0B2A6B] text-[#0B2A6B] text-xs font-bold hover:bg-blue-50 disabled:opacity-40"
                    >
                      1. Reached Shop
                    </button>
                    <button
                      type="button"
                      disabled={stage === 'out_for_delivery'}
                      onClick={() => {
                        onAdvanceOrderStage(order.id, 'out_for_delivery');
                        flash('Order picked up! Out for delivery.');
                      }}
                      className="h-10 rounded-xl bg-[#F97316] text-white text-xs font-bold hover:bg-[#EA580C] disabled:opacity-40"
                    >
                      2. Picked Up · Start Drop
                    </button>
                  </div>

                  {/* Step 3: Mandatory Delivery OTP Verification -> Auto Deliver */}
                  <div className="rounded-xl bg-[#0B2A6B]/5 border border-[#0B2A6B]/20 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#0B2A6B] flex items-center gap-1.5">
                        <KeyRound className="w-4 h-4 text-[#F97316]" />
                        3. Enter Customer Delivery OTP to Auto-Deliver
                      </p>
                      <span className="text-[10px] font-semibold text-zinc-500">
                        Ask customer for 4-digit code
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        maxLength={4}
                        value={otpInputs[order.id] ?? ''}
                        onChange={(e) =>
                          setOtpInputs((prev) => ({
                            ...prev,
                            [order.id]: e.target.value.replace(/\D/g, '').slice(0, 4),
                          }))
                        }
                        placeholder="4-digit OTP"
                        className="flex-1 h-11 px-4 rounded-xl border border-zinc-300 bg-white font-mono text-lg font-bold tracking-[0.35em] text-center focus:outline-none focus:border-[#F97316]"
                      />
                      <button
                        type="button"
                        onClick={() => handleVerifySubmit(order.id)}
                        className="h-11 px-5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 inline-flex items-center justify-center gap-1.5 shrink-0"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Verify &amp; Auto-Deliver
                      </button>
                    </div>
                    {otpErrors[order.id] && (
                      <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                        {otpErrors[order.id]}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </section>

        {completedOrders.length > 0 && (
          <section className="bg-white rounded-2xl border border-zinc-200 p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-[#0B2A6B]">
              Completed Deliveries ({completedOrders.length})
            </h2>
            <div className="divide-y divide-zinc-100 text-xs">
              {completedOrders.slice(0, 6).map((o) => (
                <div key={o.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-mono font-bold text-[#0B2A6B]">{o.orderNumber}</span>
                    <span className="text-zinc-500 ml-2">
                      {o.vendorName} → {o.customerName}
                    </span>
                  </div>
                  <span className="font-semibold text-emerald-700">
                    Delivered{o.otpVerified ? ' · OTP Verified' : ''}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="text-center pt-2">
          <button
            type="button"
            onClick={onBackToStore}
            className="text-xs font-semibold text-[#0B2A6B] hover:text-[#EA580C]"
          >
            ← Back to Customer Marketplace
          </button>
        </div>
      </main>
    </div>
  );
};
