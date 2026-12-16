import React from 'react';
import { motion } from 'framer-motion';
import { Layers, Sparkles, Package, CheckCircle2, MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { RoyalDivider } from './RoyalOrnaments';

export const FabricsAndCraft: React.FC<{ onOpenSizeGuide: () => void }> = ({ onOpenSizeGuide }) => {
  const { store } = useStore();
  const brand = store.brand;

  return (
    <>
      <section id="fabrics" className="py-16 sm:py-22 bg-royal-lattice border-b border-[#EFE6D2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.55 }}
            className="text-center max-w-2xl mx-auto space-y-3"
          >
            <span className="text-[11px] uppercase tracking-[0.28em] font-semibold text-[#B08727]">
              Textile Heritage
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-[#1A1611]">
              Signature <span className="text-royal-gold">Fabrics &amp; Tailoring</span>
            </h2>
            <p className="font-editorial text-lg sm:text-xl italic text-[#6E6556]">
              From breathable Egyptian Giza Cotton to lustrous Lachka Armani — every fabric is
              selected for grace, airflow, and lasting structure.
            </p>
            <RoyalDivider className="pt-2" />
          </motion.div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {store.fabrics.map((fabric, idx) => (
              <div
                key={`${fabric.name}-${idx}`}
                className="bg-white rounded-2xl p-6 border border-[#E7D8B6] shadow-[0_8px_24px_-12px_rgba(168,128,36,0.12)] hover:-translate-y-1 transition-transform duration-200 flex flex-col justify-between will-change-transform"
              >
                <div>
                  <div className="w-10 h-10 rounded-full bg-[#FAF5EA] border border-[#E2D1AA] flex items-center justify-center mb-4">
                    <Layers className="w-4 h-4 text-[#B08727]" />
                  </div>
                  <p className="text-[10px] uppercase tracking-[0.2em] font-semibold text-[#B08727]">
                    {fabric.origin}
                  </p>
                  <h3 className="font-display text-lg text-[#1A1611] mt-1">{fabric.name}</h3>
                  <p className="text-xs text-[#655B4C] leading-relaxed mt-2.5">
                    {fabric.description}
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-[#F4ECE0] flex items-center justify-between text-[11px] font-semibold text-[#8E6A18]">
                  <span>In Stock Collection</span>
                  <span>{fabric.count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="wholesale" className="py-16 sm:py-20 bg-white border-b border-[#EFE6D2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{ duration: 0.55 }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#FFFFFF] via-[#FDF8EC] to-[#F7EDD4] border border-[#DEC99A] p-8 sm:p-12 shadow-[0_24px_60px_-20px_rgba(168,128,36,0.2)]"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#DFCCA2]">
                  <Package className="w-3.5 h-3.5 text-[#B08727]" />
                  <span className="text-[10px] uppercase tracking-[0.22em] font-bold text-[#8E6A18]">
                    {brand.tradeMode} Partner Program
                  </span>
                </div>
                <h2 className="font-display text-2xl sm:text-4xl text-[#1A1611] leading-tight">
                  Direct From Atelier to Your Wardrobe or Boutique
                </h2>
                <p className="text-sm sm:text-base text-[#5A5041] leading-relaxed max-w-2xl">
                  Whether you are ordering a single Jubba for Jumu&apos;ah &amp; Eid or stocking
                  your Islamic menswear showroom, {brand.name} delivers assured stitching quality,
                  complimentary broaches on select Arbi Thobes, and reliable PAN-India dispatch.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-[#4E463A]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#B08727] shrink-0" />
                    <span>{brand.shipping} &amp; Safe Dispatch</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#B08727] shrink-0" />
                    <span>Bulk Wholesale Rates for Showrooms</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#B08727] shrink-0" />
                    <span>Jubba Sizes 50–58 &amp; Kurta Sizes 36–46</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#B08727] shrink-0" />
                    <span>Instant WhatsApp Support ({brand.whatsappDisplay})</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3.5 lg:items-end justify-center">
                <a
                  href={`https://wa.me/${brand.whatsappNumber}?text=${encodeURIComponent(
                    `Assalamu Alaikum ${brand.name}! I am interested in Wholesale / Bulk rates and catalog.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-royal-gold px-7 py-4 rounded-full text-white text-xs font-bold uppercase tracking-[0.15em] inline-flex items-center justify-center gap-2 shadow-md"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Request Wholesale Catalog</span>
                </a>
                <button
                  type="button"
                  onClick={onOpenSizeGuide}
                  className="px-7 py-3.5 rounded-full bg-white border border-[#C89F3C] hover:bg-[#FAF5EA] text-[#7D5C13] text-xs font-bold uppercase tracking-[0.15em] inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>View Size &amp; Fit Guide</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </>
  );
};
