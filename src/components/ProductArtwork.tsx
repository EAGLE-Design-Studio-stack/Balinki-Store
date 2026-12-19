import React, { useState } from 'react';
import {
  BookOpen,
  Boxes,
  Car,
  Flame,
  Gift,
  Heart,
  Layers,
  Palette,
  PartyPopper,
  Pencil,
  Puzzle,
  Ribbon,
  Sparkles,
} from 'lucide-react';

interface ProductVisualProps {
  imageUrl?: string;
  artworkKey?: string;
  name: string;
  className?: string;
}

const ARTWORK_PALETTE: Record<
  string,
  { bg: string; surface: string; accent: string; ink: string; tag: string }
> = {
  blocks: { bg: '#FFF7ED', surface: '#FED7AA', accent: '#EA580C', ink: '#7C2D12', tag: 'Building Play' },
  notebook: { bg: '#EFF6FF', surface: '#BFDBFE', accent: '#0B2A6B', ink: '#1E3A8A', tag: 'Stationery' },
  watercolor: { bg: '#ECFDF5', surface: '#A7F3D0', accent: '#047857', ink: '#064E3B', tag: 'Art & Craft' },
  balloons: { bg: '#FEF3C7', surface: '#FDE68A', accent: '#D97706', ink: '#78350F', tag: 'Party Decor' },
  chess: { bg: '#F5F0E8', surface: '#E4D8C5', accent: '#713F12', ink: '#27272A', tag: 'Board Game' },
  cards: { bg: '#FEF2F2', surface: '#FECACA', accent: '#DC2626', ink: '#7F1D1D', tag: 'Card Game' },
  pens: { bg: '#F0F9FF', surface: '#BAE6FD', accent: '#0284C7', ink: '#0C4A6E', tag: 'Writing Set' },
  bunny: { bg: '#FDF2F8', surface: '#FBCFE8', accent: '#DB2777', ink: '#831843', tag: 'Soft Plush' },
  wholesale: { bg: '#ECFDF5', surface: '#BBF7D0', accent: '#15803D', ink: '#14532D', tag: 'Bulk Pack' },
  candles: { bg: '#FFFBEB', surface: '#FDE68A', accent: '#B45309', ink: '#451A03', tag: 'Celebration' },
  diecast: { bg: '#F1F5F9', surface: '#CBD5E1', accent: '#B91C1C', ink: '#0F172A', tag: 'Vehicle Toy' },
  puzzle: { bg: '#ECFEFF', surface: '#A5F3FC', accent: '#0E7490', ink: '#164E63', tag: 'Brain Puzzle' },
  wrap: { bg: '#F0FDF4', surface: '#BBF7D0', accent: '#166534', ink: '#14532D', tag: 'Gift Essential' },
  'bulk-balloon': { bg: '#FFF1F2', surface: '#FECDD3', accent: '#E11D48', ink: '#881337', tag: 'Event Pack' },
  panda: { bg: '#F4F4F5', surface: '#E4E4E7', accent: '#18181B', ink: '#27272A', tag: 'Plush Buddy' },
  giftbox: { bg: '#FFF7ED', surface: '#FFEDD5', accent: '#F97316', ink: '#7C2D12', tag: 'Gift Box' },
  mug: { bg: '#EEF2FF', surface: '#C7D2FE', accent: '#3730A3', ink: '#1E1B4B', tag: 'Keepsake' },
  action: { bg: '#EFF6FF', surface: '#DBEAFE', accent: '#1D4ED8', ink: '#1E3A8A', tag: 'Kids Toy' },
};

function renderVectorMark(artworkKey: string, accent: string, ink: string) {
  const strokeProps = { strokeWidth: 1.5, className: 'w-14 h-14' };
  switch (artworkKey) {
    case 'blocks':
      return <Boxes {...strokeProps} style={{ color: accent }} />;
    case 'notebook':
      return <BookOpen {...strokeProps} style={{ color: accent }} />;
    case 'watercolor':
      return <Palette {...strokeProps} style={{ color: accent }} />;
    case 'balloons':
    case 'bulk-balloon':
      return <PartyPopper {...strokeProps} style={{ color: accent }} />;
    case 'chess':
    case 'puzzle':
      return <Puzzle {...strokeProps} style={{ color: accent }} />;
    case 'cards':
      return <Layers {...strokeProps} style={{ color: accent }} />;
    case 'pens':
      return <Pencil {...strokeProps} style={{ color: accent }} />;
    case 'bunny':
    case 'panda':
      return <Heart {...strokeProps} style={{ color: accent }} />;
    case 'wholesale':
      return <Boxes {...strokeProps} style={{ color: ink }} />;
    case 'candles':
      return <Flame {...strokeProps} style={{ color: accent }} />;
    case 'diecast':
    case 'action':
      return <Car {...strokeProps} style={{ color: accent }} />;
    case 'wrap':
      return <Ribbon {...strokeProps} style={{ color: accent }} />;
    case 'giftbox':
    case 'mug':
      return <Gift {...strokeProps} style={{ color: accent }} />;
    default:
      return <Gift {...strokeProps} style={{ color: accent }} />;
  }
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  imageUrl,
  artworkKey,
  name,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <img
        src={imageUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const key = artworkKey && ARTWORK_PALETTE[artworkKey] ? artworkKey : 'wrap';
  const theme = ARTWORK_PALETTE[key];

  return (
    <div
      className={`w-full h-full relative flex flex-col items-center justify-center overflow-hidden select-none ${className}`}
      style={{ backgroundColor: theme.bg }}
      aria-label={name}
    >
      {/* Subtle geometric studio backdrop shapes */}
      <div
        className="w-28 h-28 rounded-full opacity-70"
        style={{ backgroundColor: theme.surface }}
      />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4">
        <div className="flex items-center justify-center">
          {renderVectorMark(key, theme.accent, theme.ink)}
        </div>
        <span
          className="text-[11px] font-medium tracking-wide opacity-75"
          style={{ color: theme.ink }}
        >
          {theme.tag}
        </span>
      </div>
      {key === 'wholesale' && (
        <Sparkles
          className="w-4 h-4 absolute top-3 right-3 opacity-30"
          style={{ color: theme.accent }}
        />
      )}
    </div>
  );
};
