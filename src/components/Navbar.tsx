import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingBag,
  Instagram,
  Menu,
  X,
  Phone,
  LayoutGrid,
  Layers,
  PlayCircle,
  Package,
  Ruler,
  ChevronRight,
  MessageCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { RoyalCrest } from './RoyalOrnaments';

interface NavbarProps {
  bagCount: number;
  onOpenBag: () => void;
  onOpenSizeGuide: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  bagCount,
  onOpenBag,
  onOpenSizeGuide,
}) => {
  const { store } = useStore();
  const brand = store.brand;
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { label: 'Collections', href: '#collections', icon: LayoutGrid },
    { label: 'Fabrics', href: '#fabrics', icon: Layers },
    { label: 'Lookbook', href: '#reels', icon: PlayCircle },
    { label: 'Wholesale', href: '#wholesale', icon: Package },
  ];

  return (
    <>
      {/* Top Royal Announcement Ribbon */}
      <div className="bg-[#FAF5EA] border-b border-[#E7D8B6] text-[#5C491F] text-[11px] sm:text-xs tracking-[0.16em] uppercase py-2 px-4 text-center flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
        <span className="font-medium">{brand.tradeMode}</span>
        <span className="text-[#C89F3C]">✦</span>
        <span>{brand.shipping}</span>
        <span className="hidden sm:inline text-[#C89F3C]">✦</span>
        <span className="hidden sm:inline">WhatsApp Orders: {brand.whatsappDisplay}</span>
      </div>

      <header
        className={`sticky top-0 z-40 transition-shadow duration-200 ${
          scrolled
            ? 'bg-white shadow-[0_6px_24px_rgba(168,128,36,0.08)] border-b border-[#EADDC0]'
            : 'bg-[#FDFBF7] border-b border-[#EFE6D2]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 sm:h-20 flex items-center justify-between gap-2.5">
          {/* Brand Logo */}
          <a href="#" className="flex items-center gap-2.5 group shrink-0">
            <motion.div whileHover={{ rotate: 4, scale: 1.04 }} transition={{ duration: 0.3 }}>
              <RoyalCrest size={46} />
            </motion.div>
            <div className="flex flex-col">
              <span className="font-display text-base sm:text-lg 2xl:text-xl font-semibold tracking-[0.1em] sm:tracking-[0.12em] text-[#1A1611] group-hover:text-[#9A741E] transition-colors uppercase">
                {brand.name}
              </span>
              <span className="text-[9px] sm:text-[10px] tracking-[0.16em] 2xl:tracking-[0.24em] uppercase text-[#A88024] font-medium">
                {brand.tagline}
              </span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-3.5 2xl:gap-6 shrink-0">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] 2xl:text-xs uppercase tracking-[0.09em] 2xl:tracking-[0.14em] text-[#4E463A] hover:text-[#9E7820] transition-colors relative py-1 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-0 after:h-[1px] after:bg-[#C89F3C] hover:after:w-full after:transition-all after:duration-300"
                >
                  <Icon className="w-3.5 h-3.5 text-[#B68D2C]" />
                  <span>{item.label}</span>
                </a>
              );
            })}
            <button
              type="button"
              onClick={onOpenSizeGuide}
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] 2xl:text-xs uppercase tracking-[0.09em] 2xl:tracking-[0.14em] text-[#4E463A] hover:text-[#9E7820] transition-colors cursor-pointer"
            >
              <Ruler className="w-3.5 h-3.5 text-[#B68D2C]" />
              <span>Size Guide</span>
            </button>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={brand.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Al Noor Jubba Instagram"
              title={`${brand.handle} on Instagram`}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 w-9 h-9 2xl:w-auto 2xl:px-3 2xl:py-2 rounded-full border border-[#E5D7B7] bg-white hover:border-[#C89F3C] text-xs font-medium text-[#544A39] hover:text-[#8E6A18] transition-all whitespace-nowrap"
            >
              <Instagram className="w-4 h-4 text-[#B68D2C]" />
              <span className="hidden 2xl:inline">{brand.handle}</span>
            </a>

            <a
              href={`https://wa.me/${brand.whatsappNumber}?text=${encodeURIComponent(
                `Assalamu Alaikum ${brand.name}, I would like to inquire about your collection.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#D4B56A] bg-[#FBF6EA] hover:bg-[#F5EBD4] text-xs font-medium text-[#7D5C13] transition-all whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={onOpenBag}
              className="relative inline-flex items-center gap-1.5 px-3 2xl:px-4 py-2 rounded-full btn-royal-gold text-white text-[11px] 2xl:text-xs font-semibold tracking-[0.07em] 2xl:tracking-[0.1em] uppercase cursor-pointer shadow-sm whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Royal Bag</span>
              {bagCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-white text-[#8C6715] text-[10px] font-bold">
                  {bagCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 rounded-full border border-[#E7D8B6] bg-white text-[#4A4132]"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer (GPU opacity + translateY, zero layout reflow) */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="lg:hidden bg-white border-t border-[#EFE6D2] shadow-lg"
            >
              <div className="px-5 py-4 flex flex-col gap-1.5">
                {navLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="py-2.5 flex items-center justify-between text-xs uppercase tracking-[0.16em] text-[#3F382D] border-b border-[#F5EFE2] hover:text-[#8E6A18]"
                    >
                      <span className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-full bg-[#FAF5EA] border border-[#E7D8B6] flex items-center justify-center text-[#B08727]">
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="font-medium">{item.label}</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#C89F3C]" />
                    </a>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenSizeGuide();
                  }}
                  className="py-2.5 flex items-center justify-between text-left text-xs uppercase tracking-[0.16em] text-[#3F382D] border-b border-[#F5EFE2] hover:text-[#8E6A18] cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-[#FAF5EA] border border-[#E7D8B6] flex items-center justify-center text-[#B08727]">
                      <Ruler className="w-3.5 h-3.5" />
                    </span>
                    <span className="font-medium">Size Guide</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#C89F3C]" />
                </button>
                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <a
                    href={`https://wa.me/${brand.whatsappNumber}?text=${encodeURIComponent(
                      `Assalamu Alaikum ${brand.name}, I would like to inquire about your collection.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 px-3 rounded-full btn-royal-gold text-white flex items-center justify-center gap-2 text-xs font-semibold"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp Chat</span>
                  </a>
                  <a
                    href={brand.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-3.5 rounded-full bg-[#FAF5EA] border border-[#E7D8B6] flex items-center gap-2 text-xs font-medium text-[#8E6A18]"
                  >
                    <Instagram className="w-4 h-4" />
                    <span>Instagram</span>
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
};
