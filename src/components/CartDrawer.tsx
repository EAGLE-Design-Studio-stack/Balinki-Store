import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CartItem,
  PaymentMethod,
  SelectedLocation,
  StoreSettings,
  UserProfile,
} from '../types';
import type { DeliveryQuote } from '../lib/geo';
import { formatINR } from '../lib/geo';
import { ProductVisual } from './ProductArtwork';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  settings: StoreSettings;
  location: SelectedLocation;
  deliveryQuote: DeliveryQuote;
  userProfile: UserProfile | null;
  onUpdateQty: (productId: string, nextQty: number) => void;
  onRemoveItem: (productId: string) => void;
  onOpenLocationModal: () => void;
  onOpenAuthModal: () => void;
  onPlaceOrder: (payload: {
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    pinCode: string;
    paymentMethod: PaymentMethod;
  }) => Promise<void>;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  settings,
  location,
  deliveryQuote,
  userProfile,
  onUpdateQty,
  onRemoveItem,
  onOpenLocationModal,
  onOpenAuthModal,
  onPlaceOrder,
}) => {
  const [step, setStep] = useState<'bag' | 'checkout'>('bag');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [pinCode, setPinCode] = useState('825320');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setStep('bag');
      setError('');
      setCustomerName((prev) => prev || userProfile?.fullName || '');
      setCustomerPhone((prev) => prev || userProfile?.phone || '');
      setDeliveryAddress(location.addressText);
      setPinCode(location.pinCode || '825320');
    }
  }, [open, userProfile, location]);

  if (!open) return null;

  const itemTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const mrpTotal = items.reduce((sum, item) => sum + item.mrp * item.quantity, 0);
  const totalSavings = Math.max(0, mrpTotal - itemTotal);
  const grandTotal = itemTotal + deliveryQuote.deliveryFee;
  const freeProgress = Math.min(100, (itemTotal / Math.max(1, settings.freeDeliveryAbove)) * 100);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (customerName.trim().length < 2) {
      setError('Please enter the recipient name.');
      return;
    }
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (deliveryAddress.trim().length < 5) {
      setError('Please enter a complete delivery address.');
      return;
    }
    if (!/^\d{6}$/.test(pinCode.trim())) {
      setError('Please enter a valid 6-digit PIN code.');
      return;
    }
    setSubmitting(true);
    try {
      await onPlaceOrder({
        customerName: customerName.trim(),
        customerPhone: cleanPhone,
        deliveryAddress: deliveryAddress.trim(),
        pinCode: pinCode.trim(),
        paymentMethod,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-zinc-950/45 backdrop-blur-[2px]">
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <aside
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-zinc-200"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Cart"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B2A6B]">
              {step === 'bag' ? 'Your Cart' : 'Confirm Delivery'}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {items.reduce((sum, i) => sum + i.quantity, 0)} items · {deliveryQuote.etaLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100"
            aria-label="Close cart"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-zinc-100 flex items-center justify-center text-zinc-400 mb-4">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#0B2A6B]">Your cart is empty</h3>
            <p className="text-sm text-zinc-500 mt-1 max-w-xs">
              Add toys, gifts, stationery, or party supplies for quick delivery from Sariya.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 px-5 py-2.5 rounded-lg bg-[#F97316] text-white text-sm font-semibold hover:bg-[#EA580C]"
            >
              Browse Store
            </button>
          </div>
        ) : step === 'bag' ? (
          <>
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Delivery Mode Banner */}
              <div
                className={`rounded-xl p-3.5 border ${
                  deliveryQuote.isExpress
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-amber-50/70 border-amber-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <Clock
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        deliveryQuote.isExpress ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    />
                    <div>
                      <p
                        className={`text-xs font-bold ${
                          deliveryQuote.isExpress ? 'text-emerald-900' : 'text-amber-900'
                        }`}
                      >
                        {deliveryQuote.isExpress
                          ? `Express ${settings.expressDeliveryMinutes}-Minute Delivery`
                          : 'Normal / Standard Delivery'}
                      </p>
                      <p className="text-[11px] text-zinc-600 mt-0.5 leading-snug">
                        {deliveryQuote.notice}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenLocationModal}
                    className="text-[11px] font-semibold text-[#0B2A6B] underline whitespace-nowrap shrink-0"
                  >
                    Change
                  </button>
                </div>
              </div>

              {/* Free Delivery Progress */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-600 font-medium">
                    {deliveryQuote.freeDeliveryShortfall > 0
                      ? `Add ${formatINR(deliveryQuote.freeDeliveryShortfall)} more for free delivery`
                      : 'Free delivery unlocked on this order'}
                  </span>
                  <span className="font-mono tabular-nums text-zinc-500">
                    {formatINR(settings.freeDeliveryAbove)}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
                  <div
                    className="h-full bg-[#F97316] transition-all duration-300"
                    style={{ width: `${freeProgress}%` }}
                  />
                </div>
              </div>

              {/* Line Items */}
              <div className="divide-y divide-zinc-100">
                {items.map((item) => (
                  <div key={item.productId} className="py-3.5 flex items-center gap-3">
                    <div className="w-16 h-12 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                      <ProductVisual
                        imageUrl={item.imageUrl}
                        artworkKey={item.artworkKey}
                        name={item.name}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#0B2A6B] truncate">{item.name}</p>
                      <p className="text-[11px] text-zinc-500">{item.packSize}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="font-mono tabular-nums text-xs font-bold text-[#0B2A6B]">
                          {formatINR(item.price * item.quantity)}
                        </span>
                        {item.mrp > item.price && (
                          <span className="font-mono tabular-nums text-[11px] text-zinc-400 line-through">
                            {formatINR(item.mrp * item.quantity)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <div className="flex items-center h-8 rounded-lg bg-[#F97316] text-white overflow-hidden">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, item.quantity - 1)}
                          className="w-7 h-full flex items-center justify-center hover:bg-[#EA580C]"
                          aria-label={`Remove one ${item.name}`}
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center font-mono tabular-nums text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, item.quantity + 1)}
                          className="w-7 h-full flex items-center justify-center hover:bg-[#EA580C]"
                          aria-label={`Add one ${item.name}`}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId)}
                        className="p-1.5 text-zinc-400 hover:text-red-600"
                        aria-label={`Delete ${item.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Bill Summary */}
              <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-4 space-y-2.5 text-sm">
                <h3 className="text-xs font-bold text-[#0B2A6B]">Bill Details</h3>
                <div className="flex justify-between text-zinc-600">
                  <span>Item total</span>
                  <span className="font-mono tabular-nums">{formatINR(itemTotal)}</span>
                </div>
                {totalSavings > 0 && (
                  <div className="flex justify-between text-emerald-700 text-xs font-medium">
                    <span>Total MRP savings</span>
                    <span className="font-mono tabular-nums">-{formatINR(totalSavings)}</span>
                  </div>
                )}
                <div className="flex justify-between text-zinc-600">
                  <span>
                    Delivery fee ({deliveryQuote.isExpress ? 'Express' : 'Standard'})
                  </span>
                  <span className="font-mono tabular-nums">
                    {deliveryQuote.deliveryFee === 0 ? 'FREE' : formatINR(deliveryQuote.deliveryFee)}
                  </span>
                </div>
                <div className="pt-2.5 border-t border-zinc-200 flex justify-between font-bold text-[#0B2A6B] text-base">
                  <span>Grand Total</span>
                  <span className="font-mono tabular-nums">{formatINR(grandTotal)}</span>
                </div>
              </div>
            </div>

            {/* Footer CTA */}
            <div className="p-4 border-t border-zinc-200 bg-white">
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full h-12 px-5 rounded-xl bg-[#F97316] text-white font-semibold text-sm flex items-center justify-between hover:bg-[#EA580C] active:scale-[0.99] transition-all"
              >
                <span className="font-mono tabular-nums">{formatINR(grandTotal)}</span>
                <span className="flex items-center gap-1.5">
                  Proceed to Checkout
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmitOrder} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {!userProfile && (
                <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3 flex items-center justify-between gap-3">
                  <p className="text-xs text-zinc-600">
                    Sign in to save orders and addresses to your account.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenAuthModal}
                    className="text-xs font-semibold text-emerald-700 hover:underline whitespace-nowrap"
                  >
                    Login
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Recipient Name
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile number"
                  className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm font-mono focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-zinc-700">Delivery Address</label>
                  <button
                    type="button"
                    onClick={onOpenLocationModal}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline"
                  >
                    <MapPin className="w-3 h-3" />
                    Pick GPS / locality
                  </button>
                </div>
                <textarea
                  required
                  rows={2}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House / street, Durga Mandap Road, Sariya"
                  className="w-full p-3 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#F97316] resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">PIN Code</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full h-10 px-3 rounded-lg border border-zinc-300 text-sm font-mono focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Distance</label>
                  <div className="h-10 px-3 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center text-xs font-medium text-zinc-700 font-mono tabular-nums">
                    {deliveryQuote.distanceKm.toFixed(1)} km ({deliveryQuote.isExpress ? 'Express' : 'Std'})
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-2">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['COD', 'UPI'] as PaymentMethod[]).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`h-11 rounded-xl border text-xs font-semibold transition-colors ${
                        paymentMethod === method
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                          : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                      }`}
                    >
                      {method === 'COD' ? 'Cash on Delivery' : 'Pay via UPI on Delivery'}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between text-zinc-600">
                  <span>Mode</span>
                  <span className="font-semibold text-zinc-900">
                    {deliveryQuote.isExpress ? 'Express 10-Minute' : 'Standard Delivery'}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-600">
                  <span>Items + Delivery</span>
                  <span className="font-mono tabular-nums font-bold text-zinc-900">
                    {formatINR(grandTotal)}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-zinc-200 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep('bag')}
                className="h-12 px-4 rounded-xl border border-zinc-200 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 h-12 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Placing order...' : `Place Order · ${formatINR(grandTotal)}`}
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
};
