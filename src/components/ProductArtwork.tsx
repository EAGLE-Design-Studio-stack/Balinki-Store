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
  blocks: { bg: '#F4F1EA', surface: '#E4DAC6', accent: '#047857', ink: '#7C2D12', tag: 'Wooden Play' },
  notebook: { bg: '#F2F4F7', surface: '#DBE4F0', accent: '#334155', ink: '#0F172A', tag: 'A5 · 100 GSM' },
  watercolor: { bg: '#F0F5F2', surface: '#D6E5DC', accent: '#0F766E', ink: '#134E4A', tag: '24 Pigments' },
  balloons: { bg: '#F5F3EF', surface: '#E6DFD1', accent: '#047857', ink: '#3F3F46', tag: 'Party Decor' },
  chess: { bg: '#F3EFE9', surface: '#DED3C1', accent: '#713F12', ink: '#27272A', tag: 'Magnetic' },
  cards: { bg: '#F6F2EE', surface: '#E8DBD0', accent: '#B91C1C', ink: '#18181B', tag: '108 Cards' },
  pens: { bg: '#F2F4F5', surface: '#DDE3E8', accent: '#0369A1', ink: '#0F172A', tag: '0.5mm Ink' },
  bunny: { bg: '#F6F3EE', surface: '#EAE2D7', accent: '#9A6B4C', ink: '#44403C', tag: 'Soft Plush' },
  wholesale: { bg: '#EEF4F1', surface: '#D2E4DB', accent: '#047857', ink: '#064E3B', tag: '12-Pack' },
  candles: { bg: '#F6F2EC', surface: '#E8DDC7', accent: '#A16207', ink: '#451A03', tag: 'Gold Dipped' },
  diecast: { bg: '#F3F4F6', surface: '#DCE1E7', accent: '#B91C1C', ink: '#18181B', tag: 'Alloy Set' },
  puzzle: { bg: '#EEF3F6', surface: '#D1DFE8', accent: '#0F766E', ink: '#1E293B', tag: '200 Pieces' },
  wrap: { bg: '#F0F4F0', surface: '#D6E2D6', accent: '#166534', ink: '#14532D', tag: 'Kraft + Satin' },
  'bulk-balloon': { bg: '#F5F2F0', surface: '#E4DAD4', accent: '#059669', ink: '#3F3F46', tag: '200 Count' },
  panda: { bg: '#F4F4F5', surface: '#E4E4E7', accent: '#18181B', ink: '#27272A', tag: '35 cm Plush' },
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
      return <Car {...strokeProps} style={{ color: accent }} />;
    case 'wrap':
      return <Ribbon {...strokeProps} style={{ color: accent }} />;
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
