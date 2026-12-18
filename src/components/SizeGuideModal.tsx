import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Ruler } from 'lucide-react';
import { getStoreSizeGuide } from '../data/products';
import { useStore } from '../context/StoreContext';

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({ open, onClose }) => {
  const { store } = useStore();
  const sizeGuide = getStoreSizeGuide(store);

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
        className="fixed inset-0 z-50 bg-[#181510]/50 flex items-center justify-center p-4 overflow-hidden"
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
              <h2 className="font-display text-xl text-[#1A1611]">{sizeGuide.title}</h2>
              <p className="text-xs text-[#756A58]">{sizeGuide.subtitle}</p>
            </div>
          </div>

          <div className="space-y-4 text-xs max-h-[65dvh] overflow-y-auto overscroll-contain pr-1">
            {sizeGuide.sections.map((section) => {
              const colClass =
                section.entries.length >= 6
                  ? 'grid grid-cols-3 sm:grid-cols-6 gap-2 text-center'
                  : section.entries.length === 5
                  ? 'grid grid-cols-2 sm:grid-cols-5 gap-2 text-center'
                  : 'grid grid-cols-2 sm:grid-cols-4 gap-2 text-center';

              return (
                <div key={section.id} className="bg-white rounded-2xl border border-[#EAE0CA] p-4 space-y-2">
                  <h3 className="font-display text-sm font-semibold text-[#8E6A18]">
                    {section.title}
                  </h3>
                  {section.description && (
                    <p className="text-[#6E6556] leading-relaxed">{section.description}</p>
                  )}
                  {section.entries.length > 0 && (
                    <div className={colClass}>
                      {section.entries.map((entry, idx) => (
                        <div
                          key={`${section.id}-${idx}`}
                          className="p-2.5 rounded-xl bg-[#FAF6EC] border border-[#EDE3CE]"
                        >
                          <p className="font-bold text-[#1A1611] text-sm">{entry.size}</p>
                          {entry.detail && (
                            <p className="text-[10px] text-[#756A58] mt-0.5">{entry.detail}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
