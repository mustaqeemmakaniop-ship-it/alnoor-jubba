import React from 'react';
import { motion } from 'framer-motion';
import { Play, Instagram, ExternalLink, Sparkles } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { RoyalDivider } from './RoyalOrnaments';

const HIGHLIGHTS = [
  { label: 'Madina 💚💚', sub: 'Spiritual Heritage', url: 'https://www.instagram.com/stories/highlights/17903406189674673/' },
  { label: 'Customer Reviews', sub: 'Verified Buyers', url: 'https://www.instagram.com/stories/highlights/17953005333086656/' },
  { label: 'Packing Dispatch', sub: 'PAN India Parcels', url: 'https://www.instagram.com/stories/highlights/18480481552106383/' },
];

export const ReelsShowcase: React.FC = () => {
  const { store } = useStore();
  const brand = store.brand;

  return (
    <section id="reels" className="py-16 sm:py-22 bg-[#FDFBF7] border-b border-[#EFE6D2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 0.55 }}
          className="text-center max-w-2xl mx-auto space-y-3"
        >
          <span className="text-[11px] uppercase tracking-[0.28em] font-semibold text-[#B08727]">
            Trending Lookbook
          </span>
          <h2 className="font-display text-3xl sm:text-4xl text-[#1A1611]">
            As Seen on <span className="text-royal-gold">Instagram Reels</span>
          </h2>
          <p className="font-editorial text-lg sm:text-xl italic text-[#6E6556]">
            Over 700K+ combined views across our viral Arbi Thobe, Eid-e-Milad &amp; Kurta reels.
          </p>
          <RoyalDivider className="pt-2" />
        </motion.div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {HIGHLIGHTS.map((h) => (
            <a
              key={h.label}
              href={h.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white border border-[#E2D1AA] hover:border-[#C89F3C] shadow-xs transition-all group"
            >
              <span className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#C89F3C] to-[#EFE1B8] flex items-center justify-center text-white">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
              <span className="text-left">
                <span className="block text-xs font-semibold text-[#1A1611] group-hover:text-[#9A741E]">
                  {h.label}
                </span>
                <span className="block text-[10px] text-[#8A7E6A]">{h.sub}</span>
              </span>
            </a>
          ))}
        </div>

        <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {store.reels.map((reel, idx) => (
            <a
              key={reel.shortcode + idx}
              href={reel.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative aspect-[9/14] rounded-2xl overflow-hidden border border-[#E2D1AA] bg-white shadow-sm hover:shadow-[0_14px_30px_-10px_rgba(168,128,36,0.25)] hover:-translate-y-1 transition-[transform,box-shadow] duration-200 will-change-transform"
            >
              <img
                src={reel.image}
                alt={reel.title}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#181510]/85 via-[#181510]/20 to-transparent" />

              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-11 h-11 rounded-full bg-white/92 border border-[#DFCCA2] flex items-center justify-center text-[#9A741E] shadow-lg group-hover:scale-108 transition-transform duration-200">
                  <Play className="w-4 h-4 fill-[#B68D2C] ml-0.5" />
                </div>
              </div>

              <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/95 border border-[#DFCCA2] text-[10px] font-bold text-[#8E6A18]">
                {reel.views} Views
              </div>

              <div className="absolute inset-x-3 bottom-3 text-white">
                <p className="text-xs font-medium leading-snug line-clamp-2 group-hover:text-[#F4DE9D]">
                  {reel.title}
                </p>
              </div>
            </a>
          ))}
        </div>

        <div className="mt-10 text-center">
          <a
            href={brand.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white border border-[#C89F3C] hover:bg-[#FAF5EA] text-[#8E6A18] text-xs font-bold uppercase tracking-[0.15em] transition-all shadow-sm"
          >
            <Instagram className="w-4 h-4" />
            <span>Follow {brand.handle} on Instagram</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
};
