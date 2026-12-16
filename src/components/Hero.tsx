import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Sparkles, ShieldCheck, Truck, Award } from 'lucide-react';
import { Product } from '../data/products';
import { useStore } from '../context/StoreContext';

interface HeroProps {
  onQuickView: (product: Product) => void;
}

export const Hero: React.FC<HeroProps> = ({ onQuickView }) => {
  const { store } = useStore();
  const brand = store.brand;
  const hero = store.hero;

  const showcaseProducts = store.products.filter((p) => hero.showcaseIds.includes(p.id));
  const slides = showcaseProducts.length > 0 ? showcaseProducts : store.products.slice(0, 4);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    setActiveIdx(0);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const activeProduct = slides[activeIdx % Math.max(slides.length, 1)] || store.products[0];

  return (
    <section className="relative overflow-hidden bg-royal-lattice bg-gold-filigree border-b border-[#EDE3CE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-22 relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Editorial Copy */}
          <div className="lg:col-span-7 space-y-7">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65 }}
              className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/90 border border-[#DFCCA2] shadow-[0_2px_12px_rgba(200,159,60,0.08)]"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C89F3C]" />
              <span className="text-[11px] uppercase tracking-[0.22em] font-semibold text-[#8E6A18]">
                {brand.arabicTitle} &nbsp;•&nbsp; {brand.tradeMode}
              </span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.08 }}
              className="space-y-4"
            >
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.65rem] leading-[1.12] tracking-[0.03em] text-[#1A1611]">
                {hero.headlinePrefix}{' '}
                <span className="text-royal-gold font-semibold">{hero.headlineGold}</span>
              </h1>
              <p className="font-editorial text-xl sm:text-2xl italic text-[#6B5D46] leading-relaxed max-w-2xl">
                {hero.subtitle}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.18 }}
              className="flex flex-wrap items-center gap-4 pt-1"
            >
              <a
                href="#collections"
                className="btn-royal-gold inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full text-white text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] shadow-md"
              >
                <span>Explore Collections</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href={`https://wa.me/${brand.whatsappNumber}?text=${encodeURIComponent(
                  `Assalamu Alaikum ${brand.name}! Please share your latest Jubba & Kurta catalog with prices.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white border border-[#D7BD7F] hover:border-[#B28725] text-[#7D5C13] hover:bg-[#FCF8EE] text-xs sm:text-sm font-semibold uppercase tracking-[0.12em] transition-all shadow-sm"
              >
                <span>Order on WhatsApp</span>
              </a>
            </motion.div>

            {/* Trust Pillars */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.28 }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#EAE0CA]"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-white border border-[#E5D6B5] flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4 text-[#B68D2C]" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#1A1611] tracking-wide">
                    Premium Fabrics
                  </p>
                  <p className="text-[11px] text-[#756A58]">Giza Cotton &amp; Lachka Armani</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-white border border-[#E5D6B5] flex items-center justify-center shrink-0">
                  <Truck className="w-4 h-4 text-[#B68D2C]" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#1A1611] tracking-wide">
                    PAN India Dispatch
                  </p>
                  <p className="text-[11px] text-[#756A58]">{brand.shipping}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-white border border-[#E5D6B5] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-[#B68D2C]" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#1A1611] tracking-wide">
                    {brand.tradeMode}
                  </p>
                  <p className="text-[11px] text-[#756A58]">
                    {brand.stats.topReelViews} Reel Views &amp; Counting
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right Royal Arched Showcase */}
          {activeProduct && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.85, delay: 0.12 }}
              className="lg:col-span-5 flex flex-col items-center"
            >
              <div className="relative w-full max-w-[400px]">
                {/* Outer Gold Halo Frame */}
                <div className="relative p-3 sm:p-4 bg-white rounded-t-[220px] rounded-b-[28px] border border-[#DFCCA2] shadow-[0_24px_60px_-15px_rgba(168,128,36,0.22)]">
                  {/* Inner Gold Hairline Arch */}
                  <div className="relative overflow-hidden rounded-t-[204px] rounded-b-[18px] border border-[#C89F3C]/40 bg-[#FAF6ED] aspect-[4/5]">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={activeProduct.id}
                        src={activeProduct.image}
                        alt={activeProduct.title}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.28, ease: 'easeOut' }}
                        onClick={() => onQuickView(activeProduct)}
                        className="w-full h-full object-cover cursor-pointer"
                      />
                    </AnimatePresence>

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#1A1611]/80 via-[#1A1611]/30 to-transparent" />

                    <div className="absolute top-5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-white/95 border border-[#DFCCA2] shadow-sm whitespace-nowrap">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A741E]">
                        {activeProduct.badge || activeProduct.category}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onQuickView(activeProduct)}
                      className="absolute inset-x-4 bottom-4 text-left text-white group cursor-pointer"
                    >
                      <p className="text-[10px] uppercase tracking-[0.2em] text-[#E9CE83]">
                        {activeProduct.fabric}
                      </p>
                      <p className="font-display text-sm sm:text-base font-medium leading-snug mt-0.5 group-hover:text-[#F4DE9D] transition-colors">
                        {activeProduct.title}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-xs text-white/90">
                        <span>{activeProduct.priceLabel}</span>
                        <span className="underline decoration-[#D4AF37] underline-offset-4 text-[11px]">
                          Quick View →
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Carousel Dots */}
                <div className="mt-4 flex items-center justify-center gap-2">
                  {slides.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`View ${item.title}`}
                      onClick={() => setActiveIdx(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        idx === activeIdx
                          ? 'w-7 bg-[#C89F3C]'
                          : 'w-2 bg-[#DFCCA2] hover:bg-[#C89F3C]/60'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
};
