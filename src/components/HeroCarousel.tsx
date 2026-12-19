import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Banner } from '../types';

interface HeroCarouselProps {
  banners: Banner[];
  onSelectCategory: (categorySlug: string) => void;
  expressLabel: string;
  isExpress: boolean;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({
  banners,
  onSelectCategory,
  expressLabel,
  isExpress,
}) => {
  const activeBanners = banners.filter((b) => b.active);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (index >= activeBanners.length && activeBanners.length > 0) {
      setIndex(0);
    }
  }, [activeBanners.length, index]);

  useEffect(() => {
    if (paused || activeBanners.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % activeBanners.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [paused, activeBanners.length]);

  if (activeBanners.length === 0) return null;

  const current = activeBanners[index] ?? activeBanners[0];

  const handlePrev = () => {
    setIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length);
  };

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % activeBanners.length);
  };

  return (
    <section
      className="relative w-full overflow-hidden rounded-2xl bg-[#0B2A6B] border border-orange-200/70 group"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Featured promotions"
    >
      <div className="relative w-full aspect-[16/9] max-h-[500px] min-h-[220px]">
        {activeBanners.map((banner, i) => {
          const active = i === index;
          return (
            <div
              key={banner.id}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                active ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
              aria-hidden={!active}
            >
              <img
                src={banner.imageUrl}
                alt={banner.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              {/* Royal Navy scrim for high-contrast brand legibility */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#06173D]/90 via-[#0B2A6B]/55 to-transparent" />
            </div>
          );
        })}

        <div className="relative z-20 h-full flex flex-col justify-center px-6 sm:px-10 md:px-14 max-w-xl">
          <p className="text-xs font-semibold text-amber-300 mb-2 tracking-wide">
            {isExpress ? `${expressLabel} · Sariya, Giridih` : `Durga Mandap Road · ${expressLabel}`}
          </p>
          <h1
            className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold text-white leading-[1.08] tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            {current.title}
          </h1>
          <p className="hidden sm:block text-sm md:text-base text-blue-50/90 mt-3 leading-relaxed max-w-md">
            {current.subtitle}
          </p>
          <div className="mt-4 sm:mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectCategory(current.ctaCategory || 'all')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] text-white text-xs sm:text-sm font-bold hover:bg-[#EA580C] active:scale-[0.98] transition-all whitespace-nowrap shadow-md"
            >
              <span>{current.ctaText}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {activeBanners.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous banner"
              className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-white/95 text-[#0B2A6B] hover:bg-white shadow-sm absolute left-3 top-1/2 -translate-y-1/2 z-20 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next banner"
              className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-white/95 text-[#0B2A6B] hover:bg-white shadow-sm absolute right-3 top-1/2 -translate-y-1/2 z-20 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {activeBanners.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
            {activeBanners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show slide ${i + 1}: ${b.title}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === index ? 'w-7 bg-[#F97316]' : 'w-2 bg-white/55 hover:bg-white/85'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
