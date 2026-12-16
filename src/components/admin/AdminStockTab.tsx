import React, { useEffect, useState } from 'react';
import { Search, Plus, Minus, Save } from 'lucide-react';
import { getSizeStock, getTotalStock } from '../../data/products';
import { useStore } from '../../context/StoreContext';

interface AdminStockTabProps {
  onNotify: (msg: string) => void;
}

type StockFilter = 'all' | 'low' | 'out';

export const AdminStockTab: React.FC<AdminStockTabProps> = ({ onNotify }) => {
  const { store, updateProductInventory } = useStore();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StockFilter>('all');
  const [drafts, setDrafts] = useState<
    Record<string, { sizeStock: Record<string, number>; codAvailable: boolean }>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    const next: Record<string, { sizeStock: Record<string, number>; codAvailable: boolean }> = {};
    store.products.forEach((p) => {
      const map: Record<string, number> = {};
      p.sizes.forEach((sz) => {
        map[sz] = getSizeStock(p, sz);
      });
      next[p.id] = { sizeStock: map, codAvailable: p.codAvailable !== false };
    });
    setDrafts(next);
  }, [store.products]);

  const filtered = store.products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (q && !`${p.title} ${p.fabric}`.toLowerCase().includes(q)) return false;
    const inv = drafts[p.id];
    const stocks = p.sizes.map((sz) => inv?.sizeStock[sz] ?? getSizeStock(p, sz));
    if (filter === 'low') return stocks.some((n) => n > 0 && n <= 4);
    if (filter === 'out') return stocks.some((n) => n === 0);
    return true;
  });

  const adjustSize = (productId: string, size: string, delta: number, fallback: number) => {
    setDrafts((prev) => {
      const cur = prev[productId] || { sizeStock: {}, codAvailable: true };
      const curQty = cur.sizeStock[size] ?? fallback;
      return {
        ...prev,
        [productId]: {
          ...cur,
          sizeStock: { ...cur.sizeStock, [size]: Math.max(0, curQty + delta) },
        },
      };
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-[#E5D7B7] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All Products (${store.products.length})` },
              { id: 'low', label: 'Low Stock (1–4 pcs)' },
              { id: 'out', label: 'Has Unavailable Size (0 pcs)' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                filter === f.id
                  ? 'btn-royal-gold text-white'
                  : 'bg-[#FAF5EA] text-[#5A5041] border border-[#E6D7B6] hover:border-[#C89F3C]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[#9C7C38] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name or fabric..."
            className="w-full pl-8 pr-3 py-2 rounded-full bg-[#FDFBF7] border border-[#E2D1AA] text-xs"
          />
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((p) => {
          const inv = drafts[p.id] || {
            sizeStock: p.sizeStock || {},
            codAvailable: p.codAvailable !== false,
          };
          const totalQty = Object.values(inv.sizeStock).reduce(
            (sum, q) => sum + (Number(q) || 0),
            0
          );

          return (
            <div
              key={p.id}
              className="bg-white rounded-3xl border border-[#E5D7B7] p-4 sm:p-5 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={p.image}
                    alt={p.title}
                    className="w-12 h-14 rounded-xl object-cover border border-[#EADBC0] shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="font-semibold text-sm text-[#1A1611] truncate">{p.title}</h4>
                    <p className="text-xs text-[#6E6556]">
                      {p.fabric} • {p.priceLabel} • Total Quantity:{' '}
                      <strong className={totalQty > 0 ? 'text-emerald-700' : 'text-red-700'}>
                        {totalQty} pcs
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={savingId === p.id}
                    onClick={async () => {
                      setSavingId(p.id);
                      const res = await updateProductInventory(
                        p.id,
                        inv.sizeStock,
                        p.codAvailable !== false
                      );
                      setSavingId(null);
                      if (res.ok) {
                        onNotify(
                          `Stock updated for "${p.title}" (${getTotalStock({
                            ...p,
                            sizeStock: inv.sizeStock,
                          })} pcs available)`
                        );
                      } else {
                        onNotify(res.error || 'Could not update stock');
                      }
                    }}
                    className="btn-royal-gold inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingId === p.id ? 'Saving...' : 'Update Stock'}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1 border-t border-[#F4ECDC]">
                {p.sizes.map((sz) => {
                  const qty = inv.sizeStock[sz] ?? getSizeStock(p, sz);
                  return (
                    <div
                      key={sz}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl border ${
                        qty === 0
                          ? 'bg-red-50/70 border-red-200'
                          : qty <= 4
                            ? 'bg-amber-50/80 border-amber-200'
                            : 'bg-[#FAF5EA] border-[#E5D7B7]'
                      }`}
                    >
                      <span className="text-xs font-bold text-[#1A1611] mr-1">Size {sz}</span>
                      <button
                        type="button"
                        onClick={() => adjustSize(p.id, sz, -1, qty)}
                        aria-label={`Decrease Size ${sz} quantity`}
                        className="w-6 h-6 rounded-lg bg-white border border-[#DFCCA2] flex items-center justify-center text-[#5A5041] hover:border-[#C89F3C] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={999}
                        value={qty}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setDrafts((prev) => ({
                            ...prev,
                            [p.id]: {
                              ...inv,
                              sizeStock: { ...inv.sizeStock, [sz]: val },
                            },
                          }));
                        }}
                        className="w-12 px-1 py-1 rounded-lg bg-white border border-[#DFCCA2] text-xs font-bold text-center"
                      />
                      <button
                        type="button"
                        onClick={() => adjustSize(p.id, sz, 1, qty)}
                        aria-label={`Increase Size ${sz} quantity`}
                        className="w-6 h-6 rounded-lg bg-white border border-[#DFCCA2] flex items-center justify-center text-[#5A5041] hover:border-[#C89F3C] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
