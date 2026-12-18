import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ShoppingBag,
  PackageCheck,
  AlertCircle,
} from 'lucide-react';
import {
  getSizeAvailability,
  getSizeStock,
  Product,
} from '../data/products';
import { useStore } from '../context/StoreContext';

export interface BagItem {
  key: string;
  product: Product;
  size: string;
  color?: string;
  quantity: number;
}

interface BagDrawerProps {
  open: boolean;
  items: BagItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
  onProceedToCheckout: () => void;
}

export const BagDrawer: React.FC<BagDrawerProps> = ({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
  onProceedToCheckout,
}) => {
  const { store } = useStore();
  const brand = store.brand;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const liveItems = items.map((item) => {
    const latestProduct =
      store.products.find((p) => p.id === item.product.id) || item.product;
    const stock = getSizeStock(latestProduct, item.size);
    const availability = getSizeAvailability(latestProduct, item.size);
    return { ...item, product: latestProduct, stock, availability };
  });

  const knownSubtotal = liveItems.reduce(
    (sum, item) => sum + (item.product.price ? item.product.price * item.quantity : 0),
    0
  );
  const hasQuoteItems = liveItems.some((i) => i.product.price === null);
  const hasOutOfStockConflict = liveItems.some(
    (i) => i.stock === 0 || i.quantity > i.stock
  );

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-[#181510]/50"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md h-[100dvh] bg-[#FDFBF7] border-l border-[#E2D1AA] shadow-2xl flex flex-col will-change-transform"
          >
            {/* Header */}
            <div className="px-6 py-4 bg-white border-b border-[#EFE5D0] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#B68D2C]" />
                <div>
                  <h2 className="font-display text-lg text-[#1A1611]">Your Royal Bag</h2>
                  <p className="text-[11px] text-[#8A7E6A]">
                    Direct WhatsApp Ordering • {brand.shipping}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Royal Bag"
                className="p-2 rounded-full border border-[#EAE0CA] hover:border-[#C89F3C] text-[#4E463A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-4">
              {hasOutOfStockConflict && liveItems.length > 0 && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>
                    Please remove or reduce quantity for unavailable items before ordering on
                    WhatsApp.
                  </span>
                </div>
              )}

              {liveItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
                  <div className="w-16 h-16 rounded-full bg-[#FAF5EA] border border-[#E5D6B5] flex items-center justify-center mb-4">
                    <ShoppingBag className="w-7 h-7 text-[#C89F3C]" />
                  </div>
                  <p className="font-display text-lg text-[#1A1611]">Your Royal Bag is Empty</p>
                  <p className="text-xs text-[#756A58] mt-1.5 leading-relaxed">
                    Select your size &amp; add Jubbas, Kurtas, Pathanis, or Taaj to order directly
                    on WhatsApp.
                  </p>
                </div>
              ) : (
                <>
                  {/* Items List */}
                  {liveItems.map((item) => {
                    const exceedsStock = item.quantity > item.stock || item.stock === 0;
                    return (
                      <div
                        key={item.key}
                        className={`flex gap-3.5 p-3.5 rounded-2xl bg-white border ${
                          exceedsStock ? 'border-rose-300' : 'border-[#EAE0CA]'
                        }`}
                      >
                        <img
                          src={item.product.image}
                          alt={item.product.title}
                          className="w-20 h-20 rounded-xl object-cover border border-[#EFE5D0] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-xs font-semibold text-[#1A1611] line-clamp-2">
                              {item.product.title}
                            </h3>
                            <button
                              type="button"
                              onClick={() => onRemove(item.key)}
                              aria-label="Remove item"
                              className="text-[#9A8F7D] hover:text-red-600 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-[11px] text-[#756A58] mt-0.5">
                            Size: <strong className="text-[#1A1611]">{item.size}</strong>
                            {item.color ? ` • ${item.color}` : ''}
                          </p>
                          <p
                            className={`text-[10px] font-semibold mt-0.5 ${
                              item.stock === 0
                                ? 'text-rose-600'
                                : item.stock <= 4
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {item.stock === 0
                              ? 'Out of Stock — Please remove'
                              : item.quantity > item.stock
                                ? `Only ${item.stock} available in Size ${item.size}`
                                : item.availability.label}
                          </p>
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-xs font-bold text-[#8E6A18]">
                              {item.product.price
                                ? `₹${item.product.price * item.quantity}`
                                : 'Ask Price'}
                            </span>
                            <div className="inline-flex items-center gap-2 rounded-full border border-[#E5D6B5] bg-[#FDFBF7] px-2 py-0.5">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() => onUpdateQty(item.key, -1)}
                                className="p-0.5 text-[#5A5041] hover:text-[#9A741E] cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="text-xs font-semibold min-w-[14px] text-center">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={item.quantity >= item.stock}
                                aria-label="Increase quantity"
                                onClick={() => onUpdateQty(item.key, 1)}
                                className={`p-0.5 ${
                                  item.quantity >= item.stock
                                    ? 'text-neutral-300 cursor-not-allowed'
                                    : 'text-[#5A5041] hover:text-[#9A741E] cursor-pointer'
                                }`}
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </div>

            {/* Footer: Proceed to Checkout */}
            {liveItems.length > 0 && (
              <div className="p-5 bg-white border-t border-[#EFE5D0] space-y-3">
                <div className="flex items-center justify-between text-xs text-[#5A5041]">
                  <span className="inline-flex items-center gap-1.5">
                    <PackageCheck className="w-4 h-4 text-[#B68D2C]" />
                    {brand.shipping}
                  </span>
                  <button
                    type="button"
                    onClick={onClear}
                    className="text-[11px] text-[#8A7E6A] hover:text-[#1A1611] underline cursor-pointer"
                  >
                    Clear Bag
                  </button>
                </div>

                {knownSubtotal > 0 && (
                  <div className="flex items-center justify-between text-sm font-bold text-[#1A1611]">
                    <span>Estimated Subtotal</span>
                    <span className="text-[#8E6A18]">
                      ₹{knownSubtotal.toLocaleString('en-IN')}
                      {hasQuoteItems ? ' + Quote Items' : ''}
                    </span>
                  </div>
                )}

                {hasOutOfStockConflict ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-3.5 rounded-full text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 bg-neutral-200 text-neutral-500 cursor-not-allowed"
                  >
                    <AlertCircle className="w-4 h-4" />
                    <span>Adjust Unavailable Item</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onProceedToCheckout}
                    className="w-full py-3.5 rounded-full btn-royal-gold text-white text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shadow-md cursor-pointer"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                <p className="text-[10px] text-center text-[#8A7E6A]">
                  Next step: Enter delivery details &amp; confirm order on WhatsApp.
                </p>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
