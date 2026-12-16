import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Star,
  Upload,
  Check,
  Package,
  X,
} from 'lucide-react';
import { Product, ProductCategory, getSizeStock, getTotalStock } from '../../data/products';
import { useStore } from '../../context/StoreContext';

interface AdminProductsTabProps {
  onNotify: (msg: string) => void;
}

const createEmptyProduct = (): Product => ({
  id: `prod-${Date.now()}`,
  shortcode: `custom-${Date.now()}`,
  title: 'New Royal Jubba',
  category: 'Jubba & Thobe',
  fabric: 'Giza Cotton',
  sizes: ['50', '52', '54', '56'],
  sizeStock: { '50': 8, '52': 8, '54': 8, '56': 8 },
  codAvailable: true,
  price: 1299,
  priceLabel: '₹1,299',
  badge: 'New Arrival',
  highlightNote: 'Premium Tailored Finish',
  shippingNote: 'All India Shipping Available',
  dateLabel: new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }),
  image: '/images/products/DboDlR8DJUp.jpg',
  instagramUrl: 'https://www.instagram.com/al_noor_jubba/',
  caption: 'New arrival at Al Noor Jubba. Order directly online or via WhatsApp.',
});

export const AdminProductsTab: React.FC<AdminProductsTabProps> = ({ onNotify }) => {
  const {
    store,
    upsertProduct,
    deleteProduct,
    toggleShowcaseId,
    uploadImageFile,
    saveToDisk,
  } = useStore();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'All' | ProductCategory>('All');
  const [draft, setDraft] = useState<Product | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [sizesInput, setSizesInput] = useState('');
  const [colorsInput, setColorsInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const scrollToForm = () => {
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.products.filter((p) => {
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      if (!q) return true;
      return `${p.title} ${p.fabric} ${p.category} ${p.badge || ''}`.toLowerCase().includes(q);
    });
  }, [store.products, search, catFilter]);

  const startCreate = () => {
    const fresh = createEmptyProduct();
    setIsCreating(true);
    setDraft(fresh);
    setSizesInput(fresh.sizes.join(', '));
    setColorsInput('');
    scrollToForm();
  };

  const startEdit = (p: Product) => {
    setIsCreating(false);
    setDraft({ ...p, sizeStock: { ...(p.sizeStock || {}) } });
    setSizesInput(p.sizes.join(', '));
    setColorsInput((p.colors || []).join(', '));
    scrollToForm();
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !draft) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file);
      setDraft({ ...draft, image: url });
      onNotify('Photo uploaded cleanly!');
    } catch {
      onNotify('Photo upload failed — try JPG/PNG/WebP.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const parsedSizes = sizesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const finalSizes = parsedSizes.length > 0 ? parsedSizes : ['Free Size'];
    const parsedColors = colorsInput
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    const nextSizeStock: Record<string, number> = {};
    finalSizes.forEach((sz) => {
      const cur = draft.sizeStock?.[sz];
      nextSizeStock[sz] = typeof cur === 'number' && !Number.isNaN(cur) ? Math.max(0, cur) : 8;
    });

    const priceNum =
      draft.price !== null && !Number.isNaN(Number(draft.price)) ? Number(draft.price) : null;

    const updated: Product = {
      ...draft,
      sizes: finalSizes,
      sizeStock: nextSizeStock,
      codAvailable: draft.codAvailable !== false,
      colors: parsedColors.length > 0 ? parsedColors : undefined,
      colorCount: parsedColors.length > 0 ? parsedColors.length : draft.colorCount,
      price: priceNum,
      priceLabel: priceNum !== null ? `₹${priceNum}` : 'Inquiry on WhatsApp',
    };

    upsertProduct(updated);
    onNotify(
      isCreating
        ? `Added "${updated.title}" to catalog!`
        : `Updated "${updated.title}" (${getTotalStock(updated)} total qty)!`
    );
    setDraft(null);
    setIsCreating(false);
  };

  const handleDelete = (p: Product) => {
    deleteProduct(p.id);
    setConfirmDeleteId(null);
    if (draft?.id === p.id) setDraft(null);
    onNotify(`Deleted "${p.title}". Click "Save Permanently" to sync to disk.`);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white rounded-3xl border border-[#E5D7B7] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#A88024] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, fabric, badge..."
              className="w-full pl-10 pr-4 py-2 rounded-full bg-[#FDFBF7] border border-[#E2D1AA] text-xs focus:outline-none focus:border-[#C89F3C]"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as 'All' | ProductCategory)}
            className="px-3.5 py-2 rounded-full bg-[#FAF5EA] border border-[#E2D1AA] text-xs font-semibold text-[#5A5041]"
          >
            <option value="All">All Categories ({store.products.length})</option>
            <option value="Jubba & Thobe">Jubba &amp; Thobe</option>
            <option value="Kurta & Pathani">Kurta &amp; Pathani</option>
            <option value="Taaj & Amama">Taaj &amp; Amama</option>
          </select>
        </div>

        <button
          type="button"
          onClick={startCreate}
          className="btn-royal-gold inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-white text-xs font-bold uppercase tracking-wider cursor-pointer shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Editor Panel (shown when Adding or Editing a Product) */}
      {draft && (
        <form
          ref={formRef}
          onSubmit={handleSaveProduct}
          className="scroll-mt-24 bg-white rounded-3xl border-2 border-[#C89F3C] p-5 sm:p-6 shadow-md space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE5D0] pb-4">
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-[#9E7820]">
                {isCreating ? 'New Catalog Item' : 'Editing Product'}
              </span>
              <h3 className="font-display text-xl text-[#1A1611]">{draft.title || 'Untitled'}</h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="btn-royal-gold inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{isCreating ? 'Create Product' : 'Update Product'}</span>
              </button>
              <button
                type="button"
                onClick={() => setDraft(null)}
                aria-label="Cancel product edit"
                className="p-2 rounded-full bg-[#FAF5EA] border border-[#E2D1AA] text-[#5A5041] hover:text-[#1A1611] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Photo Box */}
            <div className="lg:col-span-4 space-y-3">
              <div className="rounded-2xl overflow-hidden border border-[#E2D1AA] bg-[#FAF5EA] aspect-[4/5]">
                <img src={draft.image} alt={draft.title} className="w-full h-full object-cover" />
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full bg-[#FAF5EA] border border-[#D4B56A] hover:bg-[#F3E6C6] text-xs font-semibold text-[#7D5C13] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload New Photo'}</span>
              </button>
            </div>

            {/* Fields */}
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="sm:col-span-2">
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA] focus:outline-none focus:border-[#C89F3C]"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Category
                </label>
                <select
                  value={draft.category}
                  onChange={(e) =>
                    setDraft({ ...draft, category: e.target.value as Product['category'] })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
                >
                  <option value="Jubba & Thobe">Jubba &amp; Thobe</option>
                  <option value="Kurta & Pathani">Kurta &amp; Pathani</option>
                  <option value="Taaj & Amama">Taaj &amp; Amama</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Fabric
                </label>
                <input
                  type="text"
                  value={draft.fabric}
                  onChange={(e) => setDraft({ ...draft, fabric: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Price in ₹ (Blank = Inquiry on WhatsApp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={draft.price ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    const num = val === '' ? null : Number(val);
                    setDraft({
                      ...draft,
                      price: num,
                      priceLabel: num !== null ? `₹${num}` : 'Inquiry on WhatsApp',
                    });
                  }}
                  placeholder="e.g. 1299"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Badge
                </label>
                <input
                  type="text"
                  value={draft.badge || ''}
                  onChange={(e) => setDraft({ ...draft, badge: e.target.value })}
                  placeholder="e.g. Bestseller, Eid Edit"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Sizes (comma separated)
                </label>
                <input
                  type="text"
                  value={sizesInput}
                  onChange={(e) => setSizesInput(e.target.value)}
                  placeholder="50, 52, 54, 56, 58"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Colors / Shades (comma separated)
                </label>
                <input
                  type="text"
                  value={colorsInput}
                  onChange={(e) => setColorsInput(e.target.value)}
                  placeholder="Pure White, Ivory, Charcoal"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
                />
              </div>

              <div className="sm:col-span-2 p-3.5 rounded-2xl bg-[#FAF5EA] border border-[#EAE0CA] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-[#7D5C13]">
                    Per-Size Quantity (0 = Unavailable)
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {sizesInput
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .map((sz) => {
                      const qty = draft.sizeStock?.[sz] ?? 8;
                      return (
                        <div
                          key={sz}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-[#E2D1AA]"
                        >
                          <span className="text-[11px] font-bold text-[#1A1611]">Size {sz}:</span>
                          <input
                            type="number"
                            min={0}
                            max={999}
                            value={qty}
                            onChange={(e) => {
                              const n = Math.max(0, Number(e.target.value) || 0);
                              setDraft({
                                ...draft,
                                sizeStock: { ...(draft.sizeStock || {}), [sz]: n },
                              });
                            }}
                            className="w-14 px-2 py-1 rounded-lg bg-[#FDFBF7] border border-[#E5D7B7] text-xs font-semibold text-center"
                          />
                        </div>
                      );
                    })}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#756A58] mb-1">
                  Description / Caption
                </label>
                <textarea
                  rows={2}
                  value={draft.caption}
                  onChange={(e) => setDraft({ ...draft, caption: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA]"
                />
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Product Inventory Table */}
      <div className="bg-white rounded-3xl border border-[#E5D7B7] overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 bg-[#FAF5EA] border-b border-[#EAE0CA] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#5A5041]">
            Showing <strong>{filtered.length}</strong> of {store.products.length} products
          </span>
          <button
            type="button"
            onClick={async () => {
              const res = await saveToDisk();
              onNotify(res.message);
            }}
            className="text-xs font-bold text-[#8E6A18] hover:underline cursor-pointer"
          >
            Sync all product changes to server disk →
          </button>
        </div>

        <div className="divide-y divide-[#F2E9D6]">
          {filtered.map((p) => {
            const totalQty = getTotalStock(p);
            const inHero = store.hero.showcaseIds.includes(p.id);

            return (
              <div
                key={p.id}
                className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FDFBF7] transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <img
                    src={p.image}
                    alt={p.title}
                    className="w-16 h-20 rounded-2xl object-cover border border-[#EADBC0] shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-semibold text-sm text-[#1A1611] truncate">{p.title}</h4>
                      {p.badge && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FAF3DE] border border-[#E5CF97] text-[10px] font-semibold text-[#8E6A18]">
                          {p.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6E6556]">
                      {p.category} • {p.fabric} •{' '}
                      <strong className="text-[#1A1611]">{p.priceLabel}</strong>
                    </p>

                    {/* Per-Size Quantity Badges */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          totalQty === 0
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : totalQty <= 8
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        <Package className="w-3 h-3" />
                        Qty: {totalQty}
                      </span>

                      {p.sizes.map((sz) => {
                        const qty = getSizeStock(p, sz);
                        return (
                          <span
                            key={sz}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-medium border ${
                              qty === 0
                                ? 'bg-red-50/70 text-red-600 border-red-200 line-through'
                                : qty <= 4
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-[#FAF5EA] text-[#4E463A] border-[#E5D7B7]'
                            }`}
                          >
                            {sz}: <strong>{qty}</strong>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Action Buttons: Hero Spotlight, Edit/Update, Delete */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleShowcaseId(p.id)}
                    title={inHero ? 'In Hero Spotlight' : 'Add to Hero Spotlight'}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full border text-[11px] font-semibold cursor-pointer transition-colors ${
                      inHero
                        ? 'bg-[#C89F3C] text-white border-[#C89F3C]'
                        : 'bg-white text-[#756A58] border-[#E2D1AA] hover:border-[#C89F3C]'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${inHero ? 'fill-white' : ''}`} />
                    <span>{inHero ? 'Featured' : 'Feature'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => startEdit(p)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF5EA] border border-[#D4B56A] hover:bg-[#F3E6C6] text-xs font-semibold text-[#7D5C13] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit / Update</span>
                  </button>

                  {confirmDeleteId === p.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        className="px-3 py-1.5 rounded-full bg-red-600 text-white text-[11px] font-bold cursor-pointer hover:bg-red-700"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 rounded-full bg-[#FAF5EA] border border-[#E2D1AA] text-[11px] font-semibold text-[#5A5041] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(p.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
