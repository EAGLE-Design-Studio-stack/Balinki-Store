import React, { useMemo } from 'react';
import { Bike, Home, Store } from 'lucide-react';
import type { Order, Rider, VendorStore } from '../types';

export interface GeoPin {
  id: string;
  label: string;
  sublabel?: string;
  lat: number;
  lng: number;
  kind: 'shop' | 'customer' | 'rider';
  status?: string;
}

interface LiveRouteMapProps {
  /** Single-order tracking mode */
  order?: Order;
  /** Fleet overview mode for Admin */
  fleetMode?: boolean;
  vendors?: VendorStore[];
  riders?: Rider[];
  activeOrders?: Order[];
  heightClass?: string;
  onSelectOrder?: (orderId: string) => void;
}

const WIDTH = 680;
const HEIGHT = 320;
const PAD_X = 68;
const PAD_Y = 56;

function projectPoints(points: { lat: number; lng: number }[]) {
  if (points.length === 0) {
    return {
      project: () => ({ x: WIDTH / 2, y: HEIGHT / 2 }),
    };
  }
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  let minLat = Math.min(...lats);
  let maxLat = Math.max(...lats);
  let minLng = Math.min(...lngs);
  let maxLng = Math.max(...lngs);

  const spanLat = Math.max(0.008, maxLat - minLat);
  const spanLng = Math.max(0.01, maxLng - minLng);

  minLat -= spanLat * 0.12;
  maxLat += spanLat * 0.12;
  minLng -= spanLng * 0.12;
  maxLng += spanLng * 0.12;

  const project = (lat: number, lng: number) => {
    const xRatio = (lng - minLng) / (maxLng - minLng);
    const yRatio = (maxLat - lat) / (maxLat - minLat);
    return {
      x: Math.round(PAD_X + xRatio * (WIDTH - PAD_X * 2)),
      y: Math.round(PAD_Y + yRatio * (HEIGHT - PAD_Y * 2)),
    };
  };

  return { project };
}

export function getRiderStageLabel(stage?: string, status?: string): string {
  if (status === 'Delivered' || stage === 'delivered') return 'Delivered to customer';
  if (stage === 'at_shop') return 'At shop · Picking up order';
  if (stage === 'out_for_delivery' || status === 'Out for Delivery') {
    return 'Picked up · On the way to customer';
  }
  if (stage === 'heading_to_shop') return 'Heading to shop for pickup';
  if (status === 'Packed') return 'Ready for pickup at shop';
  return 'Waiting for Balinki rider assignment';
}

export const LiveRouteMap: React.FC<LiveRouteMapProps> = ({
  order,
  fleetMode = false,
  vendors = [],
  riders = [],
  activeOrders = [],
  heightClass = 'h-64 sm:h-72',
}) => {
  const fleetData = useMemo(() => {
    if (!fleetMode) return null;
    const pts: { lat: number; lng: number }[] = [];
    vendors.forEach((v) => pts.push({ lat: v.lat, lng: v.lng }));
    riders.forEach((r) => {
      if (typeof r.lat === 'number' && typeof r.lng === 'number') {
        pts.push({ lat: r.lat, lng: r.lng });
      }
    });
    activeOrders.forEach((o) => {
      if (typeof o.dropLat === 'number' && typeof o.dropLng === 'number') {
        pts.push({ lat: o.dropLat, lng: o.dropLng });
      }
    });
    if (pts.length === 0) {
      pts.push({ lat: 24.1656, lng: 85.8555 }, { lat: 24.1728, lng: 85.8648 });
    }
    const { project } = projectPoints(pts);
    return { project };
  }, [fleetMode, vendors, riders, activeOrders]);

  const singleData = useMemo(() => {
    if (fleetMode || !order) return null;
    const shopLat = order.pickupLat ?? 24.1656;
    const shopLng = order.pickupLng ?? 85.8555;
    const dropLat = order.dropLat ?? shopLat + 0.008;
    const dropLng = order.dropLng ?? shopLng + 0.011;
    const riderLat =
      order.riderLat ??
      (order.status === 'Delivered'
        ? dropLat
        : order.status === 'Out for Delivery'
        ? shopLat + (dropLat - shopLat) * 0.55
        : order.riderStage === 'at_shop'
        ? shopLat
        : shopLat - 0.003);
    const riderLng =
      order.riderLng ??
      (order.status === 'Delivered'
        ? dropLng
        : order.status === 'Out for Delivery'
        ? shopLng + (dropLng - shopLng) * 0.55
        : order.riderStage === 'at_shop'
        ? shopLng
        : shopLng - 0.004);

    const pts = [
      { lat: shopLat, lng: shopLng },
      { lat: dropLat, lng: dropLng },
      ...(order.riderName ? [{ lat: riderLat, lng: riderLng }] : []),
    ];
    const { project } = projectPoints(pts);
    return {
      shopLat,
      shopLng,
      dropLat,
      dropLng,
      riderLat,
      riderLng,
      shopPos: project(shopLat, shopLng),
      dropPos: project(dropLat, dropLng),
      riderPos: project(riderLat, riderLng),
    };
  }, [fleetMode, order]);

  if (fleetMode && fleetData) {
    const { project } = fleetData;
    return (
      <div className={`relative w-full rounded-2xl border border-zinc-200 bg-[#EEF2F7] overflow-hidden ${heightClass}`}>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full h-full object-cover" aria-label="Balinki Live Fleet Map">
          <defs>
            <pattern id="fleetGrid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#DCE3EE" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width={WIDTH} height={HEIGHT} fill="url(#fleetGrid)" />
          <path d={`M0 95 L${WIDTH} 95 M0 215 L${WIDTH} 215 M150 0 L150 ${HEIGHT} M360 0 L360 ${HEIGHT} M545 0 L545 ${HEIGHT}`} stroke="#FFFFFF" strokeWidth="9" strokeOpacity="0.85" />
          <path d={`M0 155 L${WIDTH} 155 M255 0 L255 ${HEIGHT} M460 0 L460 ${HEIGHT}`} stroke="#FFFFFF" strokeWidth="4" strokeOpacity="0.65" />

          {/* Active order pickup -> drop routes */}
          {activeOrders.map((o) => {
            if (typeof o.pickupLat !== 'number' || typeof o.pickupLng !== 'number') return null;
            if (typeof o.dropLat !== 'number' || typeof o.dropLng !== 'number') return null;
            const s = project(o.pickupLat, o.pickupLng);
            const d = project(o.dropLat, o.dropLng);
            return (
              <g key={`route-${o.id}`}>
                <line
                  x1={s.x}
                  y1={s.y}
                  x2={d.x}
                  y2={d.y}
                  stroke="#F97316"
                  strokeWidth="2.5"
                  strokeDasharray="6 5"
                  strokeOpacity="0.7"
                />
                <circle cx={d.x} cy={d.y} r="6" fill="#10B981" stroke="#FFFFFF" strokeWidth="2" />
                <text x={d.x} y={d.y - 10} textAnchor="middle" fill="#065F46" fontSize="9.5" fontWeight="700">
                  {o.orderNumber}
                </text>
              </g>
            );
          })}

          {/* Partner Shops */}
          {vendors.map((v) => {
            const p = project(v.lat, v.lng);
            return (
              <g key={`shop-${v.id}`}>
                <circle cx={p.x} cy={p.y} r="20" fill="#0B2A6B" fillOpacity="0.08" />
                <rect x={p.x - 10} y={p.y - 10} width="20" height="20" rx="6" fill="#0B2A6B" stroke="#FFFFFF" strokeWidth="2" />
                <text x={p.x} y={p.y + 22} textAnchor="middle" fill="#0B2A6B" fontSize="9.5" fontWeight="700">
                  {v.name.split('—')[0].trim().slice(0, 18)}
                </text>
              </g>
            );
          })}

          {/* Live Delivery Partners */}
          {riders.map((r) => {
            if (typeof r.lat !== 'number' || typeof r.lng !== 'number') return null;
            const p = project(r.lat, r.lng);
            const color =
              r.status === 'On Delivery'
                ? '#F97316'
                : r.status === 'Available'
                ? '#059669'
                : '#64748B';
            return (
              <g key={`rider-${r.id}`}>
                {r.status !== 'Offline' && (
                  <circle cx={p.x} cy={p.y} r="18" fill={color} fillOpacity="0.18">
                    <animate attributeName="r" values="10;22;10" dur="2.2s" repeatCount="indefinite" />
                    <animate attributeName="fill-opacity" values="0.32;0.04;0.32" dur="2.2s" repeatCount="indefinite" />
                  </circle>
                )}
                <circle cx={p.x} cy={p.y} r="10" fill={color} stroke="#FFFFFF" strokeWidth="2.5" />
                <text x={p.x} y={p.y - 14} textAnchor="middle" fill="#0F172A" fontSize="9.5" fontWeight="800">
                  {r.name.split(' ')[0]}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Compact Map Legend */}
        <div className="absolute left-3 bottom-3 flex flex-wrap items-center gap-3 bg-white/95 backdrop-blur-sm border border-zinc-200 rounded-xl px-3 py-1.5 text-[11px] font-semibold text-zinc-700 shadow-sm">
          <span className="inline-flex items-center gap-1.5">
            <Store className="w-3.5 h-3.5 text-[#0B2A6B]" /> Shop
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Bike className="w-3.5 h-3.5 text-[#F97316]" /> On Delivery
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Bike className="w-3.5 h-3.5 text-emerald-600" /> Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Home className="w-3.5 h-3.5 text-emerald-600" /> Drop Point
          </span>
        </div>
      </div>
    );
  }

  if (!order || !singleData) return null;
  const { shopPos, dropPos, riderPos, riderLat, riderLng } = singleData;

  return (
    <div className={`relative w-full rounded-xl border border-orange-200/80 bg-[#EEF2F7] overflow-hidden ${heightClass}`}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-full object-cover"
        aria-label="Live delivery partner route from shop to customer"
      >
        <defs>
          <pattern id="routeGrid" width="42" height="42" patternUnits="userSpaceOnUse">
            <path d="M 42 0 L 0 0 0 42" fill="none" stroke="#DCE3EE" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={WIDTH} height={HEIGHT} fill="url(#routeGrid)" />
        <path d={`M0 84 L${WIDTH} 84 M0 205 L${WIDTH} 205 M145 0 L145 ${HEIGHT} M345 0 L345 ${HEIGHT} M520 0 L520 ${HEIGHT}`} stroke="#FFFFFF" strokeWidth="10" strokeOpacity="0.88" />
        <path d={`M0 142 L${WIDTH} 142 M245 0 L245 ${HEIGHT} M435 0 L435 ${HEIGHT}`} stroke="#FFFFFF" strokeWidth="4" strokeOpacity="0.65" />

        {/* Express radius around shop */}
        <circle cx={shopPos.x} cy={shopPos.y} r="68" fill="#0B2A6B" fillOpacity="0.06" stroke="#0B2A6B" strokeOpacity="0.2" strokeDasharray="5 5" strokeWidth="1.5" />

        {/* Planned Shop -> Customer Route */}
        <line
          x1={shopPos.x}
          y1={shopPos.y}
          x2={dropPos.x}
          y2={dropPos.y}
          stroke="#94A3B8"
          strokeWidth="4"
          strokeDasharray="8 6"
          strokeLinecap="round"
        />

        {/* If rider heading to shop, show rider -> shop leg */}
        {order.riderName && order.riderStage === 'heading_to_shop' && (
          <line
            x1={riderPos.x}
            y1={riderPos.y}
            x2={shopPos.x}
            y2={shopPos.y}
            stroke="#F97316"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        )}

        {/* If rider out for delivery or delivered, show shop -> rider leg */}
        {order.riderName && (order.riderStage === 'out_for_delivery' || order.status === 'Out for Delivery' || order.status === 'Delivered') && (
          <line
            x1={shopPos.x}
            y1={shopPos.y}
            x2={riderPos.x}
            y2={riderPos.y}
            stroke="#F97316"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        )}

        {/* Pickup Shop Pin */}
        <g>
          <rect x={shopPos.x - 13} y={shopPos.y - 13} width="26" height="26" rx="8" fill="#0B2A6B" stroke="#FFFFFF" strokeWidth="2.5" />
          <text x={shopPos.x} y={shopPos.y + 4} textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">
            S
          </text>
          <text x={shopPos.x} y={shopPos.y + 28} textAnchor="middle" fill="#0B2A6B" fontSize="10.5" fontWeight="700">
            Pickup: {(order.vendorName ?? 'Shop').slice(0, 18)}
          </text>
        </g>

        {/* Customer Drop Pin */}
        <g>
          <circle cx={dropPos.x} cy={dropPos.y} r="13" fill="#059669" stroke="#FFFFFF" strokeWidth="2.5" />
          <text x={dropPos.x} y={dropPos.y + 4} textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="800">
            H
          </text>
          <text x={dropPos.x} y={dropPos.y + 28} textAnchor="middle" fill="#065F46" fontSize="10.5" fontWeight="700">
            Drop: {order.customerName.split(' ')[0]}
          </text>
        </g>

        {/* Live Moving Delivery Partner Pin */}
        {order.riderName && (
          <g>
            {order.status !== 'Delivered' && order.status !== 'Cancelled' && (
              <circle cx={riderPos.x} cy={riderPos.y} r="20" fill="#F97316" fillOpacity="0.22">
                <animate attributeName="r" values="12;26;12" dur="1.8s" repeatCount="indefinite" />
                <animate attributeName="fill-opacity" values="0.38;0.04;0.38" dur="1.8s" repeatCount="indefinite" />
              </circle>
            )}
            <circle cx={riderPos.x} cy={riderPos.y} r="12" fill="#F97316" stroke="#FFFFFF" strokeWidth="2.5" />
            <text x={riderPos.x} y={riderPos.y + 4} textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800">
              R
            </text>
            <text x={riderPos.x} y={riderPos.y - 18} textAnchor="middle" fill="#C2410C" fontSize="10" fontWeight="800">
              {order.riderName.split(' ')[0]} (Live)
            </text>
          </g>
        )}
      </svg>

      {/* Top-right Live GPS Coordinates */}
      {order.riderName && (
        <div className="absolute right-3 top-3 bg-white/95 backdrop-blur-sm border border-zinc-200 rounded-lg px-2.5 py-1 text-[10px] font-mono tabular-nums text-[#0B2A6B] shadow-sm">
          GPS: {riderLat.toFixed(4)}, {riderLng.toFixed(4)}
        </div>
      )}
    </div>
  );
};
