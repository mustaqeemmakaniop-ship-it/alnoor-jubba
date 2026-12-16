import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Ruler } from 'lucide-react';

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        onClick={onClose}
        className="fixed inset-0 z-50 bg-[#181510]/50 flex items-center justify-center p-4"
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Al Noor Jubba Size Guide"
          initial={{ opacity: 0, scale: 0.97, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 10 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-2xl bg-[#FDFBF7] rounded-3xl border border-[#DFCCA2] shadow-2xl p-6 sm:p-8 will-change-transform"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Size Guide"
            className="absolute top-5 right-5 p-2 rounded-full bg-white border border-[#E5D7B7] text-[#4E463A] hover:border-[#C89F3C] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-full bg-white border border-[#E2D1AA] flex items-center justify-center">
              <Ruler className="w-4 h-4 text-[#B08727]" />
            </div>
            <div>
              <h2 className="font-display text-xl text-[#1A1611]">Al Noor Jubba Size Guide</h2>
              <p className="text-xs text-[#756A58]">
                Authentic sizing across our Thobes, Kurtas, Pathanis &amp; Taaj
              </p>
            </div>
          </div>

          <div className="space-y-5 text-xs">
            <div className="bg-white rounded-2xl border border-[#EAE0CA] p-4">
              <h3 className="font-display text-sm font-semibold text-[#8E6A18] mb-2">
                1. Arbi, Omani &amp; Yamni Jubba / Thobe (Length Based)
              </h3>
              <div className="grid grid-cols-5 gap-2 text-center">
                {[
                  { sz: '50', ht: '5\'2" – 5\'4"' },
                  { sz: '52', ht: '5\'5" – 5\'6"' },
                  { sz: '54', ht: '5\'7" – 5\'9"' },
                  { sz: '56', ht: '5\'10" – 6\'0"' },
                  { sz: '58', ht: '6\'1" +' },
                ].map((r) => (
                  <div
                    key={r.sz}
                    className="p-2.5 rounded-xl bg-[#FAF6EC] border border-[#EDE3CE]"
                  >
                    <p className="font-bold text-[#1A1611] text-sm">{r.sz}</p>
                    <p className="text-[10px] text-[#756A58] mt-0.5">{r.ht}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#EAE0CA] p-4">
              <h3 className="font-display text-sm font-semibold text-[#8E6A18] mb-2">
                2. Kurta &amp; Pathani Sets (Chest Size)
              </h3>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                {[
                  { sz: '36', fit: 'XS / Slim' },
                  { sz: '38', fit: 'Small' },
                  { sz: '40', fit: 'Medium' },
                  { sz: '42', fit: 'Large' },
                  { sz: '44', fit: 'XL' },
                  { sz: '46', fit: 'XXL' },
                ].map((r) => (
                  <div
                    key={r.sz}
                    className="p-2.5 rounded-xl bg-[#FAF6EC] border border-[#EDE3CE]"
                  >
                    <p className="font-bold text-[#1A1611] text-sm">{r.sz}</p>
                    <p className="text-[10px] text-[#756A58] mt-0.5">{r.fit}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#EAE0CA] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#8E6A18]">
                  3. Mufti Salman Azhari Taaj &amp; Amama
                </h3>
                <p className="text-[#6E6556] mt-0.5">
                  Taaj Cap Sizes: <strong>21, 21.5, 22, 22.5</strong> inches head circumference •
                  Double-Shaded Amama Length: <strong>4 Meters</strong>
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
