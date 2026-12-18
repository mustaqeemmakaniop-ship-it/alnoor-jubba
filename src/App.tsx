import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, Check } from 'lucide-react';
import { Product, getSizeStock } from './data/products';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { CatalogSection } from './components/CatalogSection';
import { FabricsAndCraft } from './components/FabricsAndCraft';
import { ReelsShowcase } from './components/ReelsShowcase';
import { ProductModal } from './components/ProductModal';
import { BagDrawer, BagItem } from './components/BagDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { SizeGuideModal } from './components/SizeGuideModal';
import { Footer } from './components/Footer';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((mod) => ({ default: mod.AdminPage }))
);

const AdminLoadingFallback = () => (
  <div className="min-h-screen bg-[#FAF6ED] flex flex-col items-center justify-center gap-3 p-6 text-center">
    <div className="w-10 h-10 rounded-full border-2 border-[#C89F3C] border-t-transparent animate-spin" />
    <p className="font-display text-sm uppercase tracking-[0.2em] text-[#8E6A18]">
      Loading Admin Panel...
    </p>
  </div>
);

function StorefrontContent() {
  const { store } = useStore();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [bag, setBag] = useState<BagItem[]>([]);
  const [toast, setToast] = useState<{ msg: string; showBagAction?: boolean } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string, showBagAction = false) => {
    setToast({ msg, showBagAction });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  };

  const addToBag = (product: Product, size: string, color?: string, quantity = 1) => {
    const liveProduct = store.products.find((p) => p.id === product.id) || product;
    const availableStock = getSizeStock(liveProduct, size);
    if (availableStock <= 0) {
      showToast(`Size ${size} is currently unavailable for "${liveProduct.title}"`);
      return;
    }

    const key = `${liveProduct.id}__${size}__${color || 'default'}`;
    const existingItem = bag.find((i) => i.key === key);
    const nextTotal = Math.min(availableStock, (existingItem?.quantity || 0) + quantity);

    if (existingItem && existingItem.quantity >= availableStock) {
      showToast(`Only ${availableStock} piece${availableStock === 1 ? '' : 's'} left in Size ${size}`, true);
      return;
    }

    setBag((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, product: liveProduct, quantity: nextTotal } : i));
      }
      return [
        ...prev,
        { key, product: liveProduct, size, color, quantity: Math.min(availableStock, quantity) },
      ];
    });
    showToast(`Added "${liveProduct.title}" (Size ${size})`, true);
  };

  const handleQuickAdd = (product: Product, chosenSize?: string) => {
    const sizeToUse =
      chosenSize && getSizeStock(product, chosenSize) > 0
        ? chosenSize
        : product.sizes.find((sz) => getSizeStock(product, sz) > 0);
    if (!sizeToUse) {
      setSelectedProduct(product);
      return;
    }
    addToBag(product, sizeToUse, product.colors?.[0], 1);
  };

  const updateQty = (key: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const liveProduct = store.products.find((p) => p.id === item.product.id) || item.product;
          const maxStock = getSizeStock(liveProduct, item.size);
          const nextQty = item.quantity + delta;
          if (delta > 0 && nextQty > maxStock) {
            showToast(`Only ${maxStock} left in stock for Size ${item.size}`);
            return { ...item, quantity: maxStock };
          }
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (key: string) => {
    setBag((prev) => prev.filter((item) => item.key !== key));
  };

  const totalCount = bag.reduce((sum, item) => sum + item.quantity, 0);

  const hasOverlayOpen = Boolean(selectedProduct || bagOpen || checkoutOpen || sizeGuideOpen);
  useEffect(() => {
    if (!hasOverlayOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [hasOverlayOpen]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-[#181510] overflow-x-clip">
      <Navbar
        bagCount={totalCount}
        onOpenBag={() => setBagOpen(true)}
        onOpenSizeGuide={() => setSizeGuideOpen(true)}
      />

      <main className="flex-1">
        <Hero onQuickView={setSelectedProduct} />
        <CatalogSection onQuickView={setSelectedProduct} onQuickAdd={handleQuickAdd} />
        <FabricsAndCraft onOpenSizeGuide={() => setSizeGuideOpen(true)} />
        <ReelsShowcase />
      </main>

      <Footer onOpenSizeGuide={() => setSizeGuideOpen(true)} />

      {/* Modals & Drawers */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToBag={addToBag}
      />

      <BagDrawer
        open={bagOpen}
        items={bag}
        onClose={() => setBagOpen(false)}
        onUpdateQty={updateQty}
        onRemove={removeItem}
        onClear={() => setBag([])}
        onProceedToCheckout={() => {
          setBagOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        items={bag}
        onClose={() => setCheckoutOpen(false)}
        onBackToBag={() => {
          setCheckoutOpen(false);
          setBagOpen(true);
        }}
        onOrderConfirmed={(orderId) => {
          setBag([]);
          setCheckoutOpen(false);
          showToast(`Order ${orderId} saved & WhatsApp opened!`);
        }}
      />

      <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />

      {/* Floating WhatsApp Concierge Pill */}
      <motion.a
        href={`https://wa.me/${store.brand.whatsappNumber}?text=${encodeURIComponent(
          `Assalamu Alaikum ${store.brand.name}! I am browsing your website and need assistance.`
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        whileHover={{ scale: 1.05 }}
        className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-white border border-[#D4B56A] shadow-[0_14px_34px_rgba(168,128,36,0.28)] text-xs font-semibold text-[#7D5C13] hover:bg-[#FCF8EE] transition-colors"
      >
        <span className="w-7 h-7 rounded-full btn-royal-gold text-white flex items-center justify-center">
          <MessageCircle className="w-3.5 h-3.5" />
        </span>
        <span className="hidden sm:inline">WhatsApp Concierge</span>
      </motion.a>

      {/* Toast Notification with instant Open Bag button */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-full bg-white border border-[#C89F3C] shadow-xl flex items-center gap-3 text-xs font-semibold text-[#1A1611] max-w-[92vw]"
          >
            <Check className="w-4 h-4 text-[#B08727] shrink-0" />
            <span className="truncate">{toast.msg}</span>
            {toast.showBagAction && (
              <button
                type="button"
                onClick={() => {
                  setToast(null);
                  setBagOpen(true);
                }}
                className="btn-royal-gold px-3 py-1 rounded-full text-white text-[11px] font-bold uppercase tracking-wider shrink-0 cursor-pointer"
              >
                Order in Bag →
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function App() {
  const isAdminRoute =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/'));

  return (
    <StoreProvider>
      {isAdminRoute ? (
        <Suspense fallback={<AdminLoadingFallback />}>
          <AdminPage />
        </Suspense>
      ) : (
        <StorefrontContent />
      )}
    </StoreProvider>
  );
}

export default App;
