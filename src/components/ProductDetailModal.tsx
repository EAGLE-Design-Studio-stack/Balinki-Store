import React from 'react';
import { Minus, Plus, Truck, X } from 'lucide-react';
import type { Category, Product } from '../types';
import type { DeliveryQuote } from '../lib/geo';
import { formatINR, getDiscountPercent } from '../lib/geo';
import { ProductVisual } from './ProductArtwork';

interface ProductDetailModalProps {
  product: Product | null;
  categories: Category[];
  quantity: number;
  deliveryQuote: DeliveryQuote;
  onClose: () => void;
  onAdd: (product: Product) => void;
  onUpdateQty: (productId: string, nextQty: number) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  categories,
  quantity,
  deliveryQuote,
  onClose,
  onAdd,
  onUpdateQty,
}) => {
  if (!product) return null;

  const discount = getDiscountPercent(product.mrp, product.price);
  const categoryLabels = product.categories.map((slug) => {
    const found = categories.find((c) => c.slug === slug);
    return found ? found.name : slug;
  });
  const savings = Math.max(0, product.mrp - product.price);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
      >
        {/* Left Image */}
        <div className="relative bg-zinc-100 aspect-[4/3] md:aspect-auto md:min-h-[360px]">
          <ProductVisual
            imageUrl={product.imageUrl}
            artworkKey={product.artworkKey}
            name={product.name}
          />
          {discount > 0 && (
            <span className="absolute top-4 left-4 px-2.5 py-1 rounded bg-zinc-900 text-white text-xs font-semibold font-mono tabular-nums">
              {discount}% OFF
            </span>
          )}
        </div>

        {/* Right Details */}
        <div className="p-6 flex flex-col">
          <div className="flex items-start justify-between gap-4">
            <div className="text-xs text-zinc-500 font-medium">
              {categoryLabels.join(' · ')}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 -mt-1 -mr-1 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100"
              aria-label="Close product details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B2A6B] mt-1.5 leading-tight">
            {product.name}
          </h2>
          <p className="text-xs font-medium text-zinc-500 mt-1">{product.packSize}</p>

          <p className="text-sm text-zinc-600 leading-relaxed mt-4">
            {product.description}
          </p>

          <div className="mt-5 pt-4 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-600">
            <div className="flex items-center gap-2">
              <Truck className={`w-4 h-4 ${deliveryQuote.isExpress ? 'text-emerald-600' : 'text-amber-600'}`} />
              <span className="font-medium text-zinc-800">{deliveryQuote.etaLabel}</span>
            </div>
            <span className={product.stock > 0 ? 'text-emerald-700 font-medium' : 'text-red-600 font-medium'}>
              {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
            </span>
          </div>

          <div className="mt-auto pt-6 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono tabular-nums text-2xl font-bold text-[#0B2A6B]">
                  {formatINR(product.price)}
                </span>
                {product.mrp > product.price && (
                  <span className="font-mono tabular-nums text-sm text-zinc-400 line-through">
                    {formatINR(product.mrp)}
                  </span>
                )}
              </div>
              {savings > 0 && (
                <p className="text-xs text-emerald-700 font-medium mt-0.5">
                  You save {formatINR(savings)}
                </p>
              )}
            </div>

            {quantity > 0 ? (
              <div className="flex items-center rounded-xl bg-[#F97316] text-white h-11 overflow-hidden">
                <button
                  type="button"
                  onClick={() => onUpdateQty(product.id, quantity - 1)}
                  className="w-11 h-full flex items-center justify-center hover:bg-[#EA580C] transition-colors"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center font-mono tabular-nums text-sm font-bold">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={quantity >= product.stock}
                  onClick={() => onUpdateQty(product.id, quantity + 1)}
                  className="w-11 h-full flex items-center justify-center hover:bg-[#EA580C] disabled:opacity-40 transition-colors"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => onAdd(product)}
                className="h-11 px-7 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-40 transition-colors"
              >
                Add to Cart
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
