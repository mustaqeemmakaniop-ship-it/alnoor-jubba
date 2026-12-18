import React, { useEffect, useState } from 'react';
import { ClipboardList, RefreshCw, MessageCircle, Trash2 } from 'lucide-react';
import { Order, OrderStatus } from '../../data/products';
import { useStore } from '../../context/StoreContext';

interface AdminOrdersTabProps {
  orders: Order[];
  loading: boolean;
  onRefresh: () => void;
  onNotify: (msg: string) => void;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const AdminOrdersTab: React.FC<AdminOrdersTabProps> = ({
  orders,
  loading,
  onRefresh,
  onNotify,
}) => {
  const { store, updateAdminOrder, deleteAdminOrder } = useStore();
  const [filter, setFilter] = useState<'All' | OrderStatus>('All');
  const [edits, setEdits] = useState<
    Record<string, { status: OrderStatus; trackingNumber: string }>
  >({});

  useEffect(() => {
    const next: Record<string, { status: OrderStatus; trackingNumber: string }> = {};
    orders.forEach((o) => {
      next[o.id] = { status: o.status, trackingNumber: o.trackingNumber || '' };
    });
    setEdits(next);
  }, [orders]);

  const filtered = orders.filter((o) => filter === 'All' || o.status === filter);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-[#E5D7B7] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', ...ORDER_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                filter === st
                  ? 'btn-royal-gold text-white'
                  : 'bg-[#FAF5EA] text-[#5A5041] border border-[#E6D7B6] hover:border-[#C89F3C]'
              }`}
            >
              {st}
              {st === 'All'
                ? ` (${orders.length})`
                : ` (${orders.filter((o) => o.status === st).length})`}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FAF5EA] border border-[#D4B56A] text-xs font-semibold text-[#7D5C13] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Orders</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-[#DFCCA2] p-12 text-center space-y-2">
          <ClipboardList className="w-9 h-9 text-[#C89F3C] mx-auto" />
          <p className="font-display text-xl text-[#1A1611]">Is filter me koi order nahi hai</p>
          <p className="text-xs text-[#6E6556]">
            Customer jab &ldquo;Order on WhatsApp&rdquo; click karega, uska Order Ref ID yahan
            Pending me aayega. WhatsApp par confirm hone ke baad status &ldquo;Confirmed&rdquo;
            karke stock minus karein!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const edit = edits[order.id] || {
              status: order.status,
              trackingNumber: order.trackingNumber || '',
            };
            const isDeducted =
              order.stockDeducted !== undefined
                ? order.stockDeducted
                : order.status !== 'Cancelled';
            const hasPhone = Boolean(order.address.phone && order.address.phone.trim());
            const waText = encodeURIComponent(
              `Assalamu Alaikum ${order.address.fullName}! Your ${store.brand.name} Order ${order.id} is now *${edit.status}*${
                edit.trackingNumber ? ` (AWB: ${edit.trackingNumber})` : ''
              }.`
            );

            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl border border-[#E5D7B7] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F2E9D6] pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#1A1611]">{order.id}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#FAF3DE] text-[#8E6A18] border border-[#E5CF97]">
                        {order.status}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#F7F5EF] text-[#5A5041] border border-[#E5DCC8]">
                        {order.paymentMethod}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isDeducted
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {isDeducted ? 'Stock Deducted' : 'Stock Untouched'}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E6556] mt-1">
                      {order.address.fullName}
                      {hasPhone ? ` • +91 ${order.address.phone}` : ''}
                      {order.address.city ? ` • ${order.address.city}` : ''}
                      {order.address.state ? `, ${order.address.state}` : ''}
                      {order.address.pincode ? ` - ${order.address.pincode}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-lg font-semibold text-[#1A1611]">
                      {order.total > 0
                        ? `₹${order.total.toLocaleString('en-IN')}`
                        : 'Quote on WhatsApp'}
                    </p>
                    <p className="text-[10px] text-[#756A58]">ETA: {order.estimatedDelivery}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-[#EFE5D0] space-y-1">
                    <p className="text-[10px] uppercase tracking-wider font-bold text-[#8E6A18]">
                      Items Ordered
                    </p>
                    {order.items.map((it, idx) => (
                      <p key={idx} className="text-[#3E372C]">
                        • {it.title} — <strong>Size {it.size}</strong>
                        {it.color ? ` (${it.color})` : ''} × {it.quantity}
                      </p>
                    ))}
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FDFBF7] border border-[#EFE5D0] space-y-1">
                    <p className="text-[10px] uppercase tracking-wider font-bold text-[#8E6A18]">
                      Customer &amp; Delivery Details
                    </p>
                    <p className="text-[#1A1611] font-semibold">
                      {order.address.fullName}
                      {hasPhone ? (
                        <span className="font-normal text-[#5A5041]"> • +91 {order.address.phone}</span>
                      ) : null}
                    </p>
                    <p className="text-[#3E372C]">
                      {order.address.street}
                      {order.address.landmark ? ` (Near ${order.address.landmark})` : ''}
                    </p>
                    {(order.address.city || order.address.state || order.address.pincode) && (
                      <p className="text-[#5A5041] font-medium">
                        {order.address.city}
                        {order.address.state ? `, ${order.address.state}` : ''}
                        {order.address.pincode ? ` — PIN: ${order.address.pincode}` : ''}
                      </p>
                    )}
                    {order.customerNotes && (
                      <p className="text-[#7D5C13] italic pt-0.5">
                        Note: {order.customerNotes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={edit.status}
                      onChange={(e) =>
                        setEdits((prev) => ({
                          ...prev,
                          [order.id]: { ...edit, status: e.target.value as OrderStatus },
                        }))
                      }
                      className="px-3 py-1.5 rounded-xl bg-[#FDFBF7] border border-[#DFCCA2] text-xs font-semibold text-[#1A1611]"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={edit.trackingNumber}
                      onChange={(e) =>
                        setEdits((prev) => ({
                          ...prev,
                          [order.id]: { ...edit, trackingNumber: e.target.value },
                        }))
                      }
                      placeholder="Tracking / AWB No."
                      className="px-3 py-1.5 rounded-xl bg-[#FDFBF7] border border-[#DFCCA2] text-xs text-[#1A1611] w-44"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await updateAdminOrder(
                          order.id,
                          edit.status,
                          edit.trackingNumber
                        );
                        if (res.ok) {
                          const actionNote =
                            res.stockAction === 'deducted'
                              ? ' — stock deducted!'
                              : res.stockAction === 'restored'
                                ? ' — stock auto-restored!'
                                : '';
                          onNotify(`Order ${order.id} updated to ${edit.status}${actionNote}`);
                          onRefresh();
                        } else {
                          onNotify(res.error || 'Could not update order');
                        }
                      }}
                      className="btn-royal-gold px-4 py-1.5 rounded-full text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      Update Order
                    </button>

                    {!isDeducted && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await deleteAdminOrder(order.id);
                          if (res.ok) {
                            onNotify(`Removed unconfirmed lead ${order.id} (stock untouched).`);
                            onRefresh();
                          } else {
                            onNotify(res.error || 'Could not delete order.');
                          }
                        }}
                        title="Remove abandoned lead (stock untouched)"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-[11px] font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Dismiss</span>
                      </button>
                    )}
                  </div>

                  {hasPhone && (
                    <a
                      href={`https://wa.me/91${order.address.phone}?text=${waText}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#D4B56A] text-[11px] font-semibold text-[#7D5C13] hover:bg-[#FAF5EA]"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Notify Customer on WA</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
