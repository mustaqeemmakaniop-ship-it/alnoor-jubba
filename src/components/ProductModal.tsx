import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ShoppingBag,
  ExternalLink,
  Check,
  Truck,
  Sparkles,
  MessageCircle,
  AlertCircle,
  Bell,
} from 'lucide-react';
import { generateOrderRef, getSizeAvailability, getSizeStock, Product } from '../data/products';
import { useStore } from '../context/StoreContext';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToBag: (product: Product, size: string, color?: string, quantity?: number) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({ product, onClose, onAddToBag }) => {
  const { store, logWhatsAppOrder } = useStore();
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string | undefined>(undefined);
  const [quantity, setQuantity] = useState<number>(1);
  const [added, setAdded] = useState(false);
  const [modalOrderRef, setModalOrderRef] = useState<string>(() => generateOrderRef());

  useEffect(() => {
    if (product) {
      const firstInStock = product.sizes.find((sz) => getSizeStock(product, sz) > 0);
      setSelectedSize(firstInStock || product.sizes[0] || 'Standard');
      setSelectedColor(product.colors?.[0]);
      setQuantity(1);
      setAdded(false);
      setModalOrderRef(generateOrderRef());
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const availability = getSizeAvailability(product, selectedSize);
  const isOutOfStock = availability.stock === 0;
  const inStockAlternatives = product.sizes.filter(
    (sz) => sz !== selectedSize && getSizeStock(product, sz) > 0
  );

  const whatsappMessage = isOutOfStock
    ? [
        `Assalamu Alaikum ${store.brand.name}!`,
        `Please notify me when this size is back in stock:`,
        `• Product: ${product.title}`,
        `• Fabric: ${product.fabric}`,
        `• Requested Size (Out of Stock): ${selectedSize}`,
      ].join('\n')
    : [
        `Assalamu Alaikum ${store.brand.name}!`,
        `I would like to order:`,
        `• Order Ref: ${modalOrderRef}`,
        `• Product: ${product.title}`,
        `• Fabric: ${product.fabric}`,
        `• Size: ${selectedSize}`,
        `• Qty: ${quantity}`,
        selectedColor ? `• Shade: ${selectedColor}` : null,
        product.price ? `• Listed Price: ₹${product.price}` : `• Please share price & availability`,
      ]
        .filter(Boolean)
        .join('\n');

  const handleSizeClick = (sz: string) => {
    setSelectedSize(sz);
    const maxForSize = getSizeStock(product, sz);
    setQuantity((prev) => (maxForSize > 0 ? Math.min(prev, maxForSize) : 1));
  };

  const handleAdd = () => {
    if (isOutOfStock) return;
    onAddToBag(product, selectedSize, selectedColor, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        className="fixed inset-0 z-50 bg-[#181510]/55 flex items-center justify-center p-3 sm:p-4 overflow-hidden"
        onClick={onClose}
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={product.title}
          initial={{ opacity: 0, scale: 0.97, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 10 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-4xl max-h-[90dvh] overflow-y-auto overscroll-contain bg-[#FDFBF7] rounded-3xl border border-[#DFCCA2] shadow-[0_32px_90px_rgba(24,21,16,0.28)] my-auto will-change-transform"
        >
          <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product modal"
              className="w-10 h-10 rounded-full bg-white/95 border border-[#E5D7B7] flex items-center justify-center text-[#3E372C] hover:border-[#C89F3C] hover:text-[#9A741E] transition-colors cursor-pointer shadow-sm"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2">
            {/* Image Column */}
            <div className="bg-[#FAF5EA] p-6 sm:p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#EFE5D0]">
              <div className="relative rounded-2xl overflow-hidden border border-[#DFCCA2] bg-white aspect-square shadow-sm">
                <img
                  src={product.image}
                  alt={product.title}
                  className="w-full h-full object-cover"
                />
                {product.badge && (
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/95 border border-[#DFCCA2] text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9A741E]">
                    {product.badge}
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-[#6E6556]">
                <span>{product.dateLabel}</span>
                <a
                  href={product.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#9A741E] font-medium hover:underline"
                >
                  <span>Instagram Page</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Details Column */}
            <div className="p-6 sm:p-8 flex flex-col justify-between space-y-5 bg-white">
              <div className="space-y-4">
                <div className="pr-14">
                  <p className="text-[11px] uppercase tracking-[0.22em] font-semibold text-[#B08727]">
                    {product.category}
                  </p>
                  <h2 className="font-display text-2xl sm:text-[1.65rem] text-[#1A1611] leading-snug mt-1">
                    {product.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-2xl font-bold text-[#8E6A18]">{product.priceLabel}</span>
                  <span className="inline-flex items-center gap-1 text-xs text-[#6E6556] bg-[#FAF5EA] border border-[#EADDC0] px-2.5 py-1 rounded-full">
                    <Truck className="w-3.5 h-3.5 text-[#B08727]" />
                    {product.shippingNote}
                  </span>
                </div>

                {/* Live Size Availability Box */}
                <div
                  className={`p-3 rounded-2xl border flex items-start gap-2.5 text-xs ${
                    availability.status === 'out_of_stock'
                      ? 'bg-rose-50/80 border-rose-200 text-rose-800'
                      : availability.status === 'low_stock'
                        ? 'bg-amber-50/90 border-amber-200 text-amber-900'
                        : 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                  }`}
                >
                  {availability.status === 'out_of_stock' ? (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  ) : (
                    <Check className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-bold">{availability.label}</p>
                    {isOutOfStock && inStockAlternatives.length > 0 && (
                      <p className="text-[11px] mt-0.5">
                        Available sizes right now:{' '}
                        <strong>{inStockAlternatives.join(', ')}</strong>
                      </p>
                    )}
                    {!isOutOfStock && (
                      <p className="text-[11px] opacity-85 mt-0.5">
                        Ships within 24–48 hrs • Estimated delivery in 4–7 days across India.
                      </p>
                    )}
                  </div>
                </div>

                <p className="text-sm text-[#574F42] leading-relaxed">{product.caption}</p>

                {/* Specs */}
                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[#FDFBF7] border border-[#EFE5D0] text-xs">
                  <div>
                    <span className="text-[#887D6B] uppercase tracking-wider text-[10px] block">
                      Fabric
                    </span>
                    <span className="font-semibold text-[#1A1611]">{product.fabric}</span>
                  </div>
                  {product.bottom && (
                    <div>
                      <span className="text-[#887D6B] uppercase tracking-wider text-[10px] block">
                        Bottom
                      </span>
                      <span className="font-semibold text-[#1A1611]">{product.bottom}</span>
                    </div>
                  )}
                  {product.highlightNote && (
                    <div className="col-span-2 flex items-center gap-1.5 text-[#8E6A18] pt-1 border-t border-[#F2E9D6]">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span className="font-medium">{product.highlightNote}</span>
                    </div>
                  )}
                </div>

                {/* Size Selector */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs uppercase tracking-[0.16em] font-semibold text-[#4E463A]">
                      Select Size
                    </span>
                    <span className="text-[11px] text-[#8A7E6A]">
                      {product.category === 'Jubba & Thobe'
                        ? 'Length in inches'
                        : product.category === 'Taaj & Amama'
                          ? 'Head circumference / Length'
                          : 'Chest size'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.sizes.map((size) => {
                      const active = selectedSize === size;
                      const stock = getSizeStock(product, size);
                      const out = stock === 0;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => handleSizeClick(size)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                            active
                              ? out
                                ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                                : 'bg-[#C89F3C] text-white border-[#C89F3C] shadow-sm'
                              : out
                                ? 'bg-neutral-50 text-neutral-400 border-neutral-200 line-through hover:border-rose-300'
                                : 'bg-white text-[#4A4132] border-[#E3D5B4] hover:border-[#C89F3C]'
                          }`}
                        >
                          {size}
                          {out ? ' (Out)' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quantity & Color */}
                <div className="flex flex-wrap items-center gap-4">
                  {!isOutOfStock && (
                    <div>
                      <span className="text-xs uppercase tracking-[0.16em] font-semibold text-[#4E463A] block mb-1.5">
                        Qty
                      </span>
                      <select
                        aria-label="Select quantity"
                        value={quantity}
                        onChange={(e) => setQuantity(Number(e.target.value))}
                        className="px-3.5 py-1.5 rounded-full bg-white border border-[#E3D5B4] text-xs font-semibold text-[#1A1611] focus:outline-none focus:border-[#C89F3C]"
                      >
                        {Array.from(
                          { length: Math.max(1, availability.stock) },
                          (_, i) => i + 1
                        ).map((q) => (
                          <option key={q} value={q}>
                            {q}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {product.colors && product.colors.length > 0 && (
                    <div className="flex-1 min-w-[160px]">
                      <span className="text-xs uppercase tracking-[0.16em] font-semibold text-[#4E463A] block mb-1.5">
                        Shade
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {product.colors.map((color) => {
                          const active = selectedColor === color;
                          return (
                            <button
                              key={color}
                              type="button"
                              onClick={() => setSelectedColor(color)}
                              className={`px-3 py-1 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                                active
                                  ? 'bg-[#FAF3E1] text-[#7D5C13] border-[#C89F3C]'
                                  : 'bg-white text-[#5D5343] border-[#E5D7B7] hover:border-[#C89F3C]'
                              }`}
                            >
                              {color}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={handleAdd}
                  className={`flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full border text-xs font-bold uppercase tracking-[0.14em] transition-all ${
                    isOutOfStock
                      ? 'bg-neutral-100 border-neutral-200 text-neutral-400 cursor-not-allowed'
                      : 'border-[#C89F3C] bg-[#FBF6EA] hover:bg-[#F4E9CF] text-[#7D5C13] cursor-pointer'
                  }`}
                >
                  {added ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-700" />
                      <span>Added to Royal Bag</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>{isOutOfStock ? 'Size Unavailable' : 'Add to Royal Bag'}</span>
                    </>
                  )}
                </button>
                <a
                  href={`https://wa.me/${store.brand.whatsappNumber}?text=${encodeURIComponent(
                    whatsappMessage
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (!isOutOfStock) {
                      logWhatsAppOrder({
                        orderId: modalOrderRef,
                        items: [
                          {
                            productId: product.id,
                            size: selectedSize,
                            color: selectedColor,
                            quantity,
                          },
                        ],
                      });
                      setModalOrderRef(generateOrderRef());
                    }
                  }}
                  className="flex-1 btn-royal-gold inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full text-white text-xs font-bold uppercase tracking-[0.14em] shadow-sm"
                >
                  {isOutOfStock ? <Bell className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
                  <span>{isOutOfStock ? 'Notify Me on WhatsApp' : 'Order on WhatsApp'}</span>
                </a>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
