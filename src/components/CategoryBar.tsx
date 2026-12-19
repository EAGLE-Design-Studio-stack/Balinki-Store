import React from 'react';
import {
  Boxes,
  Car,
  Gift,
  Heart,
  LayoutGrid,
  PartyPopper,
  PencilRuler,
  Puzzle,
  Sparkles,
  Tag,
} from 'lucide-react';
import type { Category } from '../types';

interface CategoryBarProps {
  categories: Category[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  Gift,
  PencilRuler,
  Car,
  PartyPopper,
  Heart,
  Puzzle,
  Boxes,
  LayoutGrid,
  Sparkles,
  Tag,
};

export const CategoryBar: React.FC<CategoryBarProps> = ({
  categories,
  selectedSlug,
  onSelect,
}) => {
  const activeCategories = categories.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <section aria-label="Shop by category" className="pt-4 pb-1">
      <div className="flex items-center justify-between mb-3.5">
        <h2 className="font-display text-lg font-bold text-[#0B2A6B]">Shop by Category</h2>
        {selectedSlug !== 'all' && (
          <button
            type="button"
            onClick={() => onSelect('all')}
            className="text-xs font-bold text-[#EA580C] hover:text-[#C2410C] whitespace-nowrap"
          >
            View all
          </button>
        )}
      </div>

      <div className="flex overflow-x-auto no-scrollbar gap-3 pb-1 lg:grid lg:grid-cols-8 lg:gap-3.5">
        {activeCategories.map((cat) => {
          const IconComponent = ICON_MAP[cat.iconName] ?? Gift;
          const isActive = selectedSlug === cat.slug;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelect(isActive ? 'all' : cat.slug)}
              className={`group flex flex-col items-center justify-center gap-2 rounded-xl px-3 py-3.5 min-w-[96px] lg:min-w-0 border transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] ${
                isActive
                  ? 'bg-[#0B2A6B] border-[#0B2A6B] text-white shadow-sm'
                  : 'bg-white border-orange-200/70 text-[#0B2A6B] hover:border-[#F97316] hover:bg-orange-50/60'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                  isActive
                    ? 'bg-[#F97316] text-white'
                    : 'bg-orange-50 text-[#EA580C] group-hover:bg-orange-100'
                }`}
              >
                <IconComponent className="w-5 h-5" strokeWidth={1.85} />
              </div>
              <span className="text-xs font-semibold text-center leading-tight line-clamp-2">
                {cat.name}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
