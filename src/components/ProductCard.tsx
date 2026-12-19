import React from 'react';
import { Minus, Plus } from 'lucide-react';
import type { Product } from '../types';
import { formatINR, getDiscountPercent } from '../lib/geo';
import { ProductVisual } from './ProductArtwork';

interface ProductCardProps {
  product: Product;
  quantity: number;
  onAdd: (product: Product) => void;
  onUpdateQty: (productId: string, nextQty: number) => void;
  onInspect: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  quantity,
  onAdd,
  onUpdateQty,
  onInspect,
}) => {
  const discount = getDiscountPercent(product.mrp, product.price);
  const outOfStock = product.stock <= 0;

  return (
    <article className="group bg-white rounded-xl border border-orange-200/70 overflow-hidden flex flex-col hover:border-[#F97316]/70 hover:shadow-[0_8px_24px_rgba(11,42,107,0.08)] hover:-translate-y-0.5 transition-all duration-200">
      <button
        type="button"
        onClick={() => onInspect(product)}
        className="relative w-full aspect-[4/3] bg-orange-50/40 overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F97316]"
        aria-label={`View details for ${product.name}`}
      >
        <ProductVisual
          imageUrl={product.imageUrl}
          artworkKey={product.artworkKey}
          name={product.name}
          className="group-hover:scale-[1.03] transition-transform duration-300"
        />
        {discount > 0 && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#0B2A6B] text-white text-[11px] font-bold font-mono tabular-nums">
            {discount}% OFF
          </span>
        )}
        {outOfStock && (
          <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
            <span className="text-xs font-bold text-[#0B2A6B] bg-white px-3 py-1 rounded border border-zinc-200">
              Out of Stock
            </span>
          </div>
        )}
      </button>

      <div className="p-3.5 flex flex-col flex-1">
        <p className="text-[11px] font-medium text-zinc-500 truncate mb-1">
          {product.packSize}
        </p>

        <button
          type="button"
          onClick={() => onInspect(product)}
          className="text-left focus:outline-none"
        >
          <h3 className="text-sm font-semibold text-[#0B2A6B] leading-snug line-clamp-2 min-h-[2.5rem] group-hover:text-[#EA580C] transition-colors">
            {product.name}
          </h3>
        </button>

        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-mono tabular-nums text-sm font-bold text-[#0B2A6B]">
              {formatINR(product.price)}
            </div>
            {product.mrp > product.price && (
              <div className="font-mono tabular-nums text-[11px] text-zinc-400 line-through">
                {formatINR(product.mrp)}
              </div>
            )}
          </div>

          {quantity > 0 ? (
            <div
              className="flex items-center rounded-lg bg-[#F97316] text-white h-9 overflow-hidden shrink-0 shadow-sm"
              role="group"
              aria-label={`Quantity for ${product.name}`}
            >
              <button
                type="button"
                onClick={() => onUpdateQty(product.id, quantity - 1)}
                className="w-8 h-full flex items-center justify-center hover:bg-[#EA580C] transition-colors"
                aria-label={`Decrease quantity of ${product.name}`}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-6 text-center text-xs font-bold font-mono tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                disabled={quantity >= product.stock}
                onClick={() => onUpdateQty(product.id, quantity + 1)}
                className="w-8 h-full flex items-center justify-center hover:bg-[#EA580C] disabled:opacity-40 transition-colors"
                aria-label={`Increase quantity of ${product.name}`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onAdd(product)}
              className="h-9 px-4 rounded-lg border border-[#F97316] text-[#EA580C] bg-orange-50/60 text-xs font-bold hover:bg-[#F97316] hover:text-white disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-zinc-400 disabled:border-zinc-300 active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
            >
              ADD
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
