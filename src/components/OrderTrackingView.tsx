import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bike,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
} from 'lucide-react';
import type { Order, OrderStatus, StoreSettings } from '../types';
import { formatINR } from '../lib/geo';
import { getRiderStageLabel, LiveRouteMap } from './LiveRouteMap';

interface OrderTrackingViewProps {
  orders: Order[];
  selectedOrderId: string | null;
  settings: StoreSettings;
  onSelectOrder: (orderId: string) => void;
  onBackToStore: () => void;
  onCancelOrder: (orderId: string) => Promise<void>;
}

const STEPS: { key: OrderStatus; label: string; caption: string }[] = [
  { key: 'Order Placed', label: 'Order Placed', caption: 'Sent to shop' },
  { key: 'Packed', label: 'Ready for Pickup', caption: 'Packed at shop' },
  { key: 'Out for Delivery', label: 'Out for Delivery', caption: 'Balinki rider en route' },
  { key: 'Delivered', label: 'Delivered', caption: 'Handed over safely' },
];

export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({
  orders,
  selectedOrderId,
  settings,
  onSelectOrder,
  onBackToStore,
  onCancelOrder,
}) => {
  const activeOrder =
    orders.find((o) => o.id === selectedOrderId) ??
    orders.find((o) => o.status !== 'Delivered' && o.status !== 'Cancelled') ??
    orders[0] ??
    null;

  const [secondsLeft, setSecondsLeft] = useState<number>(600);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!activeOrder) return;
    if (activeOrder.deliveryMode !== 'express' || activeOrder.status === 'Delivered' || activeOrder.status === 'Cancelled') {
      setSecondsLeft(0);
      return;
    }

    const updateTimer = () => {
      const createdMs = new Date(activeOrder.createdAt).getTime();
      const targetMs = createdMs + activeOrder.etaMinutes * 60 * 1000;
      const diff = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    updateTimer();
    const id = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(id);
  }, [activeOrder]);

  if (!activeOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="w-16 h-16 rounded-2xl bg-zinc-100 flex items-center justify-center text-zinc-400 mx-auto mb-4">
          <Truck className="w-7 h-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-zinc-900">No orders to track yet</h1>
        <p className="text-sm text-zinc-500 mt-2">
          Place an order from Balinki Gift And Toys to see live step-by-step tracking and rider updates.
        </p>
        <button
          type="button"
          onClick={onBackToStore}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
        >
          <ShoppingBag className="w-4 h-4" />
          Start Shopping
        </button>
      </div>
    );
  }

  const currentStepIdx =
    activeOrder.status === 'Cancelled'
      ? -1
      : Math.max(0, STEPS.findIndex((s) => s.key === activeOrder.status));

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await onCancelOrder(activeOrder.id);
    } catch (err) {
      console.error('Cancel order failed:', err);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Store
        </button>

        {orders.length > 1 && (
          <select
            value={activeOrder.id}
            onChange={(e) => onSelectOrder(e.target.value)}
            className="h-9 px-3 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 focus:outline-none focus:border-emerald-600"
            aria-label="Choose order to track"
          >
            {orders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.orderNumber} · {o.status} ({formatINR(o.grandTotal)})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Main Tracking Card */}
      <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-zinc-500 font-mono">
              Order {activeOrder.orderNumber} ·{' '}
              {activeOrder.deliveryMode === 'express' ? 'Express Delivery' : 'Standard Delivery'}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-900 mt-1">
              {activeOrder.status === 'Cancelled'
                ? 'Order Cancelled'
                : activeOrder.status === 'Delivered'
                ? 'Delivered to your doorstep'
                : activeOrder.deliveryMode === 'express'
                ? `Arriving in ${mins}:${secs}`
                : settings.standardEtaText}
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              {activeOrder.deliveryAddress}, {activeOrder.pinCode} ({activeOrder.distanceKm.toFixed(1)} km from{' '}
              {activeOrder.vendorName || settings.storeName})
            </p>
          </div>

          <div className="flex flex-wrap items-stretch gap-3 shrink-0">
            {activeOrder.deliveryOtp &&
              activeOrder.status !== 'Delivered' &&
              activeOrder.status !== 'Cancelled' && (
                <div className="rounded-xl bg-[#0B2A6B] text-white px-5 py-3 text-center shadow-sm">
                  <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-amber-300">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Delivery OTP
                  </div>
                  <div className="font-mono tabular-nums text-3xl font-extrabold tracking-[0.22em] mt-0.5 pl-1">
                    {activeOrder.deliveryOtp}
                  </div>
                  <p className="text-[10px] text-blue-200 mt-0.5">
                    Share at doorstep to verify
                  </p>
                </div>
              )}

            {activeOrder.status === 'Delivered' && activeOrder.otpVerified && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-5 py-3 text-center flex flex-col justify-center">
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  OTP Verified Delivery
                </div>
                <p className="text-[11px] text-emerald-700 mt-0.5">
                  Handed over securely
                </p>
              </div>
            )}

            {activeOrder.deliveryMode === 'express' &&
              activeOrder.status !== 'Delivered' &&
              activeOrder.status !== 'Cancelled' && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-5 py-3.5 text-center flex flex-col justify-center">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-800">
                    <Clock className="w-3.5 h-3.5" />
                    Express Timer
                  </div>
                  <div className="font-mono tabular-nums text-3xl font-bold text-emerald-700 mt-0.5">
                    {mins}:{secs}
                  </div>
                </div>
              )}
          </div>
        </div>

        {/* Step-by-Step Progress Bar */}
        <div className="px-6 sm:px-8 py-6 border-b border-zinc-100">
          {activeOrder.status === 'Cancelled' ? (
            <p className="text-sm text-red-700 font-medium">
              This order was cancelled before dispatch.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {STEPS.map((step, i) => {
                const done = i <= currentStepIdx;
                const current = i === currentStepIdx;
                return (
                  <div key={step.key} className="relative">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold transition-colors ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : 'bg-zinc-100 text-zinc-400 border border-zinc-200'
                        }`}
                      >
                        {i === 0 && <CheckCircle2 className="w-4 h-4" />}
                        {i === 1 && <Package className="w-4 h-4" />}
                        {i === 2 && <Truck className="w-4 h-4" />}
                        {i === 3 && <MapPin className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-bold truncate ${
                            current ? 'text-emerald-700' : done ? 'text-zinc-900' : 'text-zinc-400'
                          }`}
                        >
                          {step.label}
                        </p>
                        <p className="text-[11px] text-zinc-500 truncate">{step.caption}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Interactive Stylized Rider Route Map Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-3">
          <div className="lg:col-span-2 p-6 sm:p-8 bg-zinc-50/80 border-b lg:border-b-0 lg:border-r border-zinc-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#0B2A6B]">
                  Live Delivery Partner Location
                </h2>
                <p className="text-[11px] font-semibold text-[#EA580C]">
                  {getRiderStageLabel(activeOrder.riderStage, activeOrder.status)}
                </p>
              </div>
              <span className="text-xs text-zinc-500 font-mono tabular-nums">
                {activeOrder.distanceKm.toFixed(1)} km · Balinki Delivery
              </span>
            </div>

            <LiveRouteMap order={activeOrder} heightClass="h-60 sm:h-64" />

            <div className="bg-white border border-orange-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-full text-white flex items-center justify-center shrink-0 ${
                    activeOrder.riderName ? 'bg-[#F97316]' : 'bg-[#0B2A6B]'
                  }`}
                >
                  {activeOrder.riderName ? <Bike className="w-4 h-4" /> : <Store className="w-4 h-4" />}
                </div>
                <div className="text-xs min-w-0">
                  {activeOrder.riderName ? (
                    <>
                      <p className="font-bold text-[#0B2A6B] truncate">
                        Balinki Partner: {activeOrder.riderName}
                      </p>
                      <p className="text-zinc-600 flex items-center gap-1.5 truncate">
                        <Phone className="w-3 h-3 shrink-0" />
                        <span className="font-mono">{activeOrder.riderPhone || '9801122334'}</span>
                        {activeOrder.riderVehicle && (
                          <span className="hidden sm:inline text-zinc-400">· {activeOrder.riderVehicle}</span>
                        )}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-bold text-[#0B2A6B]">
                        Assigning nearest Balinki delivery partner
                      </p>
                      <p className="text-zinc-500 truncate">
                        Pickup shop: {activeOrder.vendorName || settings.storeName}
                      </p>
                    </>
                  )}
                </div>
              </div>
              {activeOrder.locationUpdatedAt && (
                <span className="text-[10px] font-mono text-zinc-500">
                  Updated {new Date(activeOrder.locationUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              )}
            </div>
          </div>

          {/* Right Order Summary */}
          <div className="p-6 flex flex-col justify-between space-y-5">
            <div>
              <h2 className="text-sm font-bold text-zinc-900 mb-3">Order Items</h2>
              <div className="divide-y divide-zinc-100">
                {activeOrder.items.map((item, idx) => (
                  <div key={`${item.productId}-${idx}`} className="py-2.5 flex justify-between text-xs gap-2">
                    <span className="text-zinc-700 truncate">
                      <span className="font-mono font-semibold text-zinc-900">{item.quantity}×</span>{' '}
                      {item.name}
                    </span>
                    <span className="font-mono tabular-nums font-medium text-zinc-900 shrink-0">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 pt-3 border-t border-zinc-200 space-y-1.5 text-xs">
                <div className="flex justify-between text-zinc-500">
                  <span>Item total</span>
                  <span className="font-mono tabular-nums">{formatINR(activeOrder.itemTotal)}</span>
                </div>
                <div className="flex justify-between text-zinc-500">
                  <span>Delivery fee</span>
                  <span className="font-mono tabular-nums">
                    {activeOrder.deliveryFee === 0 ? 'FREE' : formatINR(activeOrder.deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-zinc-900 pt-1">
                  <span>Total ({activeOrder.paymentMethod})</span>
                  <span className="font-mono tabular-nums">{formatINR(activeOrder.grandTotal)}</span>
                </div>
              </div>
            </div>

            {activeOrder.status === 'Order Placed' && (
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancel}
                className="w-full h-10 rounded-lg border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-50 transition-colors"
              >
                {cancelling ? 'Cancelling...' : 'Cancel Order'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
