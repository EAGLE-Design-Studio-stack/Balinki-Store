import React, { useState } from 'react';
import { Check, LocateFixed, MapPin, Navigation, X } from 'lucide-react';
import type { SelectedLocation, StoreSettings, UserAddress } from '../types';
import { haversineDistanceKm, PRESET_LOCATIONS } from '../lib/geo';

interface LocationModalProps {
  open: boolean;
  onClose: () => void;
  settings: StoreSettings;
  selectedLocation: SelectedLocation;
  savedAddresses: UserAddress[];
  onSelectLocation: (loc: SelectedLocation) => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({
  open,
  onClose,
  settings,
  selectedLocation,
  savedAddresses,
  onSelectLocation,
}) => {
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [gpsMessage, setGpsMessage] = useState('');

  if (!open) return null;

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      setGpsMessage('Geolocation is not supported in this browser. Pick a locality below.');
      return;
    }
    setGpsStatus('loading');
    setGpsMessage('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const km = haversineDistanceKm(settings.lat, settings.lng, lat, lng);
        setGpsStatus('idle');
        onSelectLocation({
          label: 'Current GPS Location',
          addressText: `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)}) · ${km.toFixed(1)} km from store`,
          pinCode: km <= settings.expressRadiusKm ? '825320' : '815301',
          lat,
          lng,
          source: 'gps',
        });
        onClose();
      },
      () => {
        setGpsStatus('error');
        setGpsMessage('Could not access GPS permission. Select any Sariya or Giridih locality below.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-[2px]">
      <div
        className="w-full max-w-lg bg-white rounded-2xl border border-zinc-200 shadow-xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-modal-title"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
          <div>
            <h2 id="location-modal-title" className="font-display text-lg font-bold text-zinc-900">
              Select Delivery Location
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Express {settings.expressDeliveryMinutes}-min delivery within {settings.expressRadiusKm} km of our Sariya store
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100"
            aria-label="Close location modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Detect GPS */}
          <button
            type="button"
            onClick={handleUseGps}
            disabled={gpsStatus === 'loading'}
            className="w-full flex items-center justify-center gap-2 h-11 rounded-xl bg-[#F97316] text-white text-sm font-semibold hover:bg-[#EA580C] disabled:opacity-60 transition-colors"
          >
            <LocateFixed className="w-4 h-4" />
            <span>{gpsStatus === 'loading' ? 'Detecting GPS location...' : 'Use my current GPS location'}</span>
          </button>
          {gpsMessage && <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">{gpsMessage}</p>}

          {/* Saved Addresses */}
          {savedAddresses.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-zinc-500 mb-2">Saved Addresses</h3>
              <div className="space-y-2">
                {savedAddresses.map((addr) => {
                  const lat = addr.lat ?? settings.lat;
                  const lng = addr.lng ?? settings.lng;
                  const km = haversineDistanceKm(settings.lat, settings.lng, lat, lng);
                  const express = km <= settings.expressRadiusKm;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        onSelectLocation({
                          label: addr.label,
                          addressText: `${addr.line1}, ${addr.city} - ${addr.pinCode}`,
                          pinCode: addr.pinCode,
                          lat,
                          lng,
                          source: 'address',
                        });
                        onClose();
                      }}
                      className="w-full text-left flex items-start justify-between gap-3 p-3 rounded-xl border border-zinc-200 hover:border-emerald-400 hover:bg-emerald-50/30 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                          <span>{addr.label}</span>
                          <span className="text-[11px] font-medium text-zinc-500 font-mono tabular-nums">
                            {km.toFixed(1)} km · {express ? 'Express' : 'Standard'}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 truncate mt-0.5">
                          {addr.line1}, {addr.city}
                        </p>
                      </div>
                      <Navigation className="w-4 h-4 text-zinc-400 shrink-0 mt-1" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Preset Localities */}
          <div>
            <h3 className="text-xs font-semibold text-zinc-500 mb-2">Test Express vs Standard Zones</h3>
            <div className="space-y-2">
              {PRESET_LOCATIONS.map((loc) => {
                const km = haversineDistanceKm(settings.lat, settings.lng, loc.lat, loc.lng);
                const express = km <= settings.expressRadiusKm;
                const isSelected = selectedLocation.label === loc.label;
                return (
                  <button
                    key={loc.label}
                    type="button"
                    onClick={() => {
                      onSelectLocation(loc);
                      onClose();
                    }}
                    className={`w-full text-left flex items-start justify-between gap-3 p-3 rounded-xl border transition-colors ${
                      isSelected
                        ? 'border-[#F97316] bg-emerald-50/50'
                        : 'border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <MapPin
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          express ? 'text-[#F97316]' : 'text-amber-600'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-zinc-900 truncate">{loc.label}</div>
                        <div className="text-xs text-zinc-500 mt-0.5">
                          {km.toFixed(1)} km from store ·{' '}
                          <span className={express ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                            {express ? `Express ${settings.expressDeliveryMinutes} min` : 'Standard Delivery'}
                          </span>
                        </div>
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#F97316] shrink-0 mt-1" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="text-xs text-zinc-500 pt-2 border-t border-zinc-100">
            Store hub: <span className="font-medium text-zinc-700">{settings.address}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
