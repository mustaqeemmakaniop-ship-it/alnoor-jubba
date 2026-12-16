import React, { useMemo, useState } from 'react';
import { Eye, ShoppingBag, Search, Sparkles, Play, MessageCircle } from 'lucide-react';
import {
  generateOrderRef,
  getSizeAvailability,
  getSizeStock,
  getStoreCategories,
  getTotalStock,
  Product,
} from '../data/products';
import { useStore } from '../context/StoreContext';
import { RoyalDivider } from './RoyalOrnaments';

interface CatalogSectionProps {
  onQuickView: (product: Product) => void;
  onQuickAdd: (product: Product, chosenSize?: string) => void;
}

const DEFAULT_FABRIC_FILTERS = [
  'Giza Cotton',
  'Lachka Armani',
  'Cotton Twill',
  'Cotton Butter',
  'Omani Weave',
];

export const CatalogSection: React.FC<CatalogSectionProps> = ({ onQuickView, onQuickAdd }) => {
  const { store, logWhatsAppOrder } = useStore();
  const categories = useMemo(() => ['All', ...getStoreCategories(store)], [store]);
  const fabricFilters = useMemo(() => {
    const extra = store.products
      .map((p) => p.fabric)
      .filter(
        (f) =>
          f &&
          !DEFAULT_FABRIC_FILTERS.some((df) => f.toLowerCase().includes(df.toLowerCase())) &&
          !f.toLowerCase().includes('ghiza')
      );
    return ['All Fabrics', ...Array.from(new Set([...DEFAULT_FABRIC_FILTERS, ...extra]))];
  }, [store.products]);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [activeFabric, setActiveFabric] = useState<string>('All Fabrics');
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [cardOrderRef, setCardOrderRef] = useState<string>(() => generateOrderRef());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return store.products.filter((p) => {
      if (activeCategory !== 'All' && p.category !== activeCategory) return false;
      if (activeFabric !== 'All Fabrics') {
        const fab = p.fabric.toLowerCase();
        const target = activeFabric.toLowerCase();
        if (target === 'giza cotton') {
          if (!fab.includes('giza') && !fab.includes('ghiza')) return false;
        } else if (target === 'lachka armani') {
          if (!fab.includes('lachka') && !fab.includes('armani')) return false;
        } else if (!fab.includes(target)) {
          return false;
        }
      }
      if (q) {
        const hay = `${p.title} ${p.fabric} ${p.category} ${p.caption}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [store.products, activeCategory, activeFabric, query]);

  const visibleProducts =
    showAll || activeCategory !== 'All' || activeFabric !== 'All Fabrics' || query
      ? filtered
      : filtered.slice(0, 12);

  return (
    <section id="collections" className="py-16 sm:py-22 bg-[#FFFFFF] relative border-b border-[#EFE6D2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-[11px] uppercase tracking-[0.28em] font-semibold text-[#B08727]">
            Curated From {store.brand.handle}
          </span>
          <h2 className="font-display text-3xl sm:text-4xl text-[#1A1611] tracking-[0.04em]">
            The Royal <span className="text-royal-gold">Collection</span>
          </h2>
          <p className="font-editorial text-lg sm:text-xl italic text-[#6E6556]">
            Handpicked Armani &amp; Ghiza Cotton Jubbas, Omani Thobes, Cotton Butter Kurtas &amp;
            Pathanis — crafted for dignity and luminous presence.
          </p>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-[#7D5C13]">
            <span className="px-3 py-1 rounded-full bg-[#FAF5EA] border border-[#E5D6B5]">
              1. Pick Your Size
            </span>
            <span className="text-[#C89F3C]">→</span>
            <span className="px-3 py-1 rounded-full bg-[#FAF5EA] border border-[#E5D6B5]">
              2. Add to Bag or Tap WhatsApp
            </span>
            <span className="text-[#C89F3C]">→</span>
            <span className="px-3 py-1 rounded-full bg-[#FAF5EA] border border-[#E5D6B5]">
              3. Instant WhatsApp Order
            </span>
          </div>
          <RoyalDivider className="pt-2" />
        </div>

        {/* Controls */}
        <div className="mt-10 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-full bg-[#FAF5EA] border border-[#E7D8B6]">
              {categories.map((cat) => {
                const isActive = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-4 sm:px-5 py-2 rounded-full text-xs font-semibold tracking-[0.1em] uppercase transition-colors duration-150 cursor-pointer ${
                      isActive
                        ? 'btn-royal-gold text-white shadow-sm'
                        : 'text-[#5A5041] hover:text-[#9A741E]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-[#B08727] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Jubba, Giza, Armani, Taaj..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#FDFBF7] border border-[#E4D5B3] text-xs text-[#1A1611] placeholder:text-[#9A8F7D] focus:outline-none focus:border-[#C89F3C] focus:ring-2 focus:ring-[#C89F3C]/15 transition-all"
                />
              </div>
            </div>
          </div>

          {/* Fabric Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] uppercase tracking-[0.18em] text-[#8A7E6A] mr-1">
              Fabric:
            </span>
            {fabricFilters.map((fab) => {
              const active = activeFabric === fab;
              return (
                <button
                  key={fab}
                  type="button"
                  onClick={() => setActiveFabric(fab)}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-medium border transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'bg-[#F8EED6] border-[#C89F3C] text-[#7D5C13] font-semibold'
                      : 'bg-white border-[#EAE0CA] text-[#6E6556] hover:border-[#D4B56A]'
                  }`}
                >
                  {fab}
                </button>
              );
            })}
            <span className="ml-auto text-xs text-[#8A7E6A]">
              Showing <strong className="text-[#1A1611]">{visibleProducts.length}</strong> of{' '}
              {filtered.length} pieces
            </span>
          </div>
        </div>

        {/* Product Grid */}
        {filtered.length === 0 ? (
          <div className="mt-12 py-16 text-center rounded-3xl bg-[#FDFBF7] border border-[#EFE5D0]">
            <p className="font-display text-lg text-[#1A1611]">No matching garments found</p>
            <p className="text-sm text-[#756A58] mt-1">
              Try clearing your fabric filter or search query.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setActiveFabric('All Fabrics');
                setQuery('');
              }}
              className="mt-4 px-5 py-2 rounded-full border border-[#C89F3C] text-xs font-semibold uppercase tracking-wider text-[#8E6A18] hover:bg-[#FAF3E1] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div
            key={`${activeCategory}__${activeFabric}__${showAll}`}
            className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-grid-in"
          >
              {visibleProducts.map((product) => {
                const totalStock = getTotalStock(product);
                const firstInStock = product.sizes.find((sz) => getSizeStock(product, sz) > 0);
                const activeSize =
                  selectedSizes[product.id] || firstInStock || product.sizes[0] || 'Standard';
                const sizeAvail = getSizeAvailability(product, activeSize);
                const sizeOut = sizeAvail.stock === 0;
                const cardWaText = encodeURIComponent(
                  sizeOut
                    ? `Assalamu Alaikum ${store.brand.name}! Please notify me when "${product.title}" (Size ${activeSize}) is back in stock.`
                    : `Assalamu Alaikum ${store.brand.name}! I want to order "${product.title}" (${product.fabric}, Size ${activeSize}, ${product.priceLabel}).\n*Order Ref:* ${cardOrderRef}`
                );

                return (
                  <article
                    key={product.id}
                    className="group relative flex flex-col bg-[#FDFBF7] rounded-2xl border border-[#EAE0CA] hover:border-[#C89F3C] overflow-hidden shadow-[0_4px_16px_rgba(168,128,36,0.05)] hover:shadow-[0_14px_30px_-10px_rgba(168,128,36,0.18)] transition-[border-color,box-shadow] duration-200"
                  >
                    {/* Image Container */}
                    <div
                      onClick={() => onQuickView(product)}
                      className="relative aspect-[4/4.3] overflow-hidden bg-[#FAF5EA] cursor-pointer"
                    >
                      <img
                        src={product.image}
                        alt={product.title}
                        loading="lazy"
                        decoding="async"
                        className={`w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] will-change-transform ${
                          totalStock === 0 ? 'opacity-65 grayscale-[25%]' : ''
                        }`}
                      />
                      <div className="pointer-events-none absolute inset-2 rounded-xl border border-white/40 group-hover:border-[#E4C87D]/70 transition-colors duration-200" />

                      {(product.badge || product.isReel) && (
                        <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 border border-[#DFCCA2] shadow-xs">
                          {product.isReel ? (
                            <Play className="w-3 h-3 text-[#B68D2C] fill-[#B68D2C]" />
                          ) : (
                            <Sparkles className="w-3 h-3 text-[#B68D2C]" />
                          )}
                          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8E6A18]">
                            {product.badge || 'Reel'}
                          </span>
                        </div>
                      )}

                      {totalStock === 0 ? (
                        <div className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full bg-[#1A1611]/90 text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                          Out of Stock
                        </div>
                      ) : (
                        product.price !== null && (
                          <div className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full btn-royal-gold text-white text-xs font-bold shadow-sm">
                            ₹{product.price}
                          </div>
                        )
                      )}

                      <div className="absolute inset-x-3 bottom-3 opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-[opacity,transform] duration-200 flex gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickView(product);
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-white/95 text-[#1A1611] hover:text-[#9A741E] text-[11px] font-semibold uppercase tracking-wider border border-[#DFCCA2] shadow-md cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Check Sizes &amp; Stock</span>
                        </button>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between bg-white">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em] text-[#A88024] font-semibold">
                          <span>{product.category}</span>
                          <span className="text-[#8A7E6A] font-normal">{product.fabric}</span>
                        </div>

                        <h3
                          onClick={() => onQuickView(product)}
                          className="mt-1.5 font-display text-sm sm:text-[15px] font-semibold text-[#1A1611] group-hover:text-[#8E6A18] transition-colors leading-snug line-clamp-2 cursor-pointer"
                        >
                          {product.title}
                        </h3>

                        {/* Live Availability Tag for Selected Size */}
                        <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium">
                          {totalStock === 0 || sizeOut ? (
                            <span className="text-rose-700">● {sizeAvail.label}</span>
                          ) : sizeAvail.status === 'low_stock' ? (
                            <span className="text-amber-700">
                              ● Size {activeSize}: Only {sizeAvail.stock} left
                            </span>
                          ) : (
                            <span className="text-emerald-700">● Size {activeSize}: In Stock</span>
                          )}
                        </div>

                        {/* Interactive Size Selector */}
                        <div className="mt-2 flex flex-wrap gap-1">
                          {product.sizes.slice(0, 6).map((sz) => {
                            const stock = getSizeStock(product, sz);
                            const out = stock === 0;
                            const isSelected = activeSize === sz;
                            return (
                              <button
                                key={sz}
                                type="button"
                                onClick={() =>
                                  setSelectedSizes((prev) => ({ ...prev, [product.id]: sz }))
                                }
                                title={out ? `Size ${sz}: Out of Stock` : `Size ${sz}: ${stock} left`}
                                className={`px-2.5 py-0.5 rounded-full border text-[10px] font-semibold transition-colors duration-100 cursor-pointer ${
                                  isSelected
                                    ? out
                                      ? 'bg-rose-50 border-rose-300 text-rose-700 line-through'
                                      : 'btn-royal-gold border-[#C89F3C] text-white shadow-xs'
                                    : out
                                      ? 'bg-neutral-50 border-neutral-200 text-neutral-400 line-through hover:border-rose-200'
                                      : 'bg-[#FAF6EC] border-[#EDE3CE] text-[#5A5041] hover:border-[#C89F3C]'
                                }`}
                              >
                                {sz}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#F4ECE0] space-y-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-bold text-[#8E6A18]">
                            {product.priceLabel}
                          </span>
                          <span className="text-[10px] text-[#8A7E6A] truncate">
                            {product.shippingNote}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={totalStock === 0 || sizeOut}
                            onClick={() => onQuickAdd(product, activeSize)}
                            aria-label={`Add ${product.title} Size ${activeSize} to Royal Bag`}
                            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full border text-[11px] font-semibold uppercase tracking-wider transition-colors duration-150 ${
                              totalStock === 0 || sizeOut
                                ? 'bg-neutral-100 border-neutral-200 text-neutral-400 cursor-not-allowed'
                                : 'bg-[#FAF5EA] hover:bg-[#F2E5C7] text-[#7D5C13] border-[#E2D1AA] cursor-pointer'
                            }`}
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>{totalStock === 0 || sizeOut ? 'Unavailable' : 'Add'}</span>
                          </button>

                          <a
                            href={`https://wa.me/${store.brand.whatsappNumber}?text=${cardWaText}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              if (!sizeOut) {
                                logWhatsAppOrder({
                                  orderId: cardOrderRef,
                                  items: [
                                    {
                                      productId: product.id,
                                      size: activeSize,
                                      color: product.colors?.[0],
                                      quantity: 1,
                                    },
                                  ],
                                });
                                setCardOrderRef(generateOrderRef());
                              }
                            }}
                            className="flex-1 btn-royal-gold inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-white text-[11px] font-bold uppercase tracking-wider shadow-xs"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>{sizeOut ? 'Notify' : 'WhatsApp'}</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
          </div>
        )}

        {/* Show All Toggle */}
        {!showAll &&
          activeCategory === 'All' &&
          activeFabric === 'All Fabrics' &&
          !query &&
          filtered.length > 12 && (
            <div className="mt-12 text-center">
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-white border border-[#C89F3C] hover:bg-[#FAF5EA] text-[#8E6A18] text-xs font-bold uppercase tracking-[0.16em] transition-all shadow-sm cursor-pointer"
              >
                <span>View All {filtered.length} Royal Pieces</span>
              </button>
            </div>
          )}
      </div>
    </section>
  );
};
