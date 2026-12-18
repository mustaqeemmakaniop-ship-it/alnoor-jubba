import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { generateOrderRef, getSizeStock, ShippingAddress } from '../data/products';
import { useStore } from '../context/StoreContext';
import type { BagItem } from './BagDrawer';

interface CheckoutModalProps {
  open: boolean;
  items: BagItem[];
  onClose: () => void;
  onBackToBag: () => void;
  onOrderConfirmed: (orderId: string) => void;
}

type FieldErrors = Partial<Record<keyof ShippingAddress, string>>;

const INITIAL_ADDRESS: ShippingAddress = {
  fullName: '',
  phone: '',
  street: '',
  landmark: '',
  city: '',
  state: '',
  pincode: '',
};

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  open,
  items,
  onClose,
  onBackToBag,
  onOrderConfirmed,
}) => {
  const { store, logWhatsAppOrder } = useStore();
  const brand = store.brand;

  const [address, setAddress] = useState<ShippingAddress>(INITIAL_ADDRESS);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [orderRef, setOrderRef] = useState<string>(() => generateOrderRef());

  useEffect(() => {
    if (open) {
      setOrderRef(generateOrderRef());
      setErrors({});
    }
  }, [open]);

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
    return { ...item, product: latestProduct, stock };
  });

  const knownSubtotal = liveItems.reduce(
    (sum, item) => sum + (item.product.price ? item.product.price * item.quantity : 0),
    0
  );
  const hasQuoteItems = liveItems.some((i) => i.product.price === null);
  const hasOutOfStockConflict = liveItems.some(
    (i) => i.stock === 0 || i.quantity > i.stock
  );

  const updateField = (field: keyof ShippingAddress, value: string) => {
    setAddress((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = (): { valid: boolean; cleanAddress: ShippingAddress } => {
    const cleanPhone = address.phone.replace(/\D/g, '').slice(-10);
    const cleanPincode = address.pincode.replace(/\D/g, '');
    const cleanAddress: ShippingAddress = {
      fullName: address.fullName.trim(),
      phone: cleanPhone,
      street: address.street.trim(),
      landmark: address.landmark?.trim() || '',
      city: address.city.trim(),
      state: address.state.trim(),
      pincode: cleanPincode,
    };

    const nextErrors: FieldErrors = {};
    if (cleanAddress.fullName.length < 2) {
      nextErrors.fullName = 'Please enter your full name';
    }
    if (!/^\d{10}$/.test(cleanAddress.phone)) {
      nextErrors.phone = 'Enter a valid 10-digit mobile / WhatsApp number';
    }
    if (cleanAddress.street.length < 5) {
      nextErrors.street = 'Please enter your complete house / street address';
    }
    if (cleanAddress.city.length < 2) {
      nextErrors.city = 'Please enter your city';
    }
    if (cleanAddress.state.length < 2) {
      nextErrors.state = 'Please enter your state';
    }
    if (!/^\d{6}$/.test(cleanAddress.pincode)) {
      nextErrors.pincode = 'Enter a valid 6-digit PIN code';
    }

    setErrors(nextErrors);
    return { valid: Object.keys(nextErrors).length === 0, cleanAddress };
  };

  const buildWhatsAppUrl = (cleanAddress: ShippingAddress) => {
    const itemLines = liveItems.map((item, idx) => {
      const unitLabel = item.product.price
        ? `₹${item.product.price * item.quantity}`
        : 'Ask Price';
      return `${idx + 1}. *${item.product.title}*\n   • Size: ${item.size}${
        item.color ? ` | Shade: ${item.color}` : ''
      } | Fabric: ${item.product.fabric}\n   • Qty: ${item.quantity} | Price: ${unitLabel}`;
    });

    const addressLine = [
      cleanAddress.street,
      cleanAddress.landmark ? `Near ${cleanAddress.landmark}` : '',
      `${cleanAddress.city}, ${cleanAddress.state} - ${cleanAddress.pincode}`,
    ]
      .filter(Boolean)
      .join(', ');

    const lines = [
      `Assalamu Alaikum *${brand.name}*!`,
      `I would like to confirm my *Retail Order*:`,
      `*Order Ref:* ${orderRef}`,
      '',
      ...itemLines,
      '',
      knownSubtotal > 0
        ? `*Estimated Total:* ₹${knownSubtotal}${hasQuoteItems ? ' (+ Quote items)' : ''}`
        : '*Order Pricing:* Please share retail price & stock confirmation',
      '',
      '*Customer & Delivery Details:*',
      `• Name: ${cleanAddress.fullName}`,
      `• Phone: +91 ${cleanAddress.phone}`,
      `• Address: ${addressLine}`,
      note.trim() ? `• Note: ${note.trim()}` : '',
      '',
      'Please confirm stock & share order updates.',
    ].filter((l) => l !== '');

    return `https://wa.me/${brand.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (liveItems.length === 0 || hasOutOfStockConflict) return;

    const { valid, cleanAddress } = validate();
    if (!valid) return;

    const confirmedId = orderRef;
    const waUrl = buildWhatsAppUrl(cleanAddress);

    logWhatsAppOrder({
      orderId: confirmedId,
      note: note.trim() || undefined,
      address: cleanAddress,
      items: liveItems.map((i) => ({
        productId: i.product.id,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
      })),
    });

    window.open(waUrl, '_blank', 'noopener,noreferrer');

    setAddress(INITIAL_ADDRESS);
    setNote('');
    setErrors({});
    setOrderRef(generateOrderRef());
    onOrderConfirmed(confirmedId);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-[#181510]/60 backdrop-blur-[2px] flex items-start sm:items-center justify-center p-0 sm:p-4 overflow-hidden"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.99 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-4xl h-[100dvh] sm:h-auto sm:max-h-[92vh] bg-[#FDFBF7] sm:rounded-3xl border border-[#DFCCA2] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 sm:px-7 py-4 bg-white border-b border-[#EFE5D0] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onBackToBag}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF5EA] border border-[#E2D1AA] hover:border-[#C89F3C] text-xs font-semibold text-[#6B5015] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Bag</span>
                </button>
                <div>
                  <h2 className="font-display text-lg sm:text-xl text-[#1A1611]">
                    Royal Checkout
                  </h2>
                  <p className="text-[11px] text-[#8A7E6A]">
                    Ref: <span className="font-mono font-semibold text-[#7D5C13]">{orderRef}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Checkout"
                className="p-2 rounded-full border border-[#EAE0CA] hover:border-[#C89F3C] text-[#4E463A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <form
              onSubmit={handleConfirmOrder}
              noValidate
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-7 pb-10 sm:pb-7 grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              {/* Left: Mandatory Customer Form */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white rounded-3xl border border-[#E6D7B6] p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#F2E9D6] pb-3">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#B68D2C]" />
                      <h3 className="font-display text-base text-[#1A1611]">
                        Customer &amp; Delivery Details
                      </h3>
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8E6A18]">
                      * Required
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5A5041] mb-1">
                        Full Name *
                      </label>
                      <div className="relative">
                        <User className="w-3.5 h-3.5 text-[#A08A5B] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          name="fullName"
                          value={address.fullName}
                          onChange={(e) => updateField('fullName', e.target.value)}
                          placeholder="e.g. Zaid Shaikh"
                          className={`w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#FDFBF7] border text-xs focus:outline-none ${
                            errors.fullName
                              ? 'border-rose-400 focus:border-rose-500'
                              : 'border-[#E2D1AA] focus:border-[#C89F3C]'
                          }`}
                        />
                      </div>
                      {errors.fullName && (
                        <p className="mt-1 text-[11px] text-rose-600">{errors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5A5041] mb-1">
                        Mobile / WhatsApp Number *
                      </label>
                      <div className="relative">
                        <Phone className="w-3.5 h-3.5 text-[#A08A5B] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          name="phone"
                          inputMode="numeric"
                          value={address.phone}
                          onChange={(e) => updateField('phone', e.target.value)}
                          placeholder="10-digit number (e.g. 9876543210)"
                          className={`w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#FDFBF7] border text-xs focus:outline-none ${
                            errors.phone
                              ? 'border-rose-400 focus:border-rose-500'
                              : 'border-[#E2D1AA] focus:border-[#C89F3C]'
                          }`}
                        />
                      </div>
                      {errors.phone && (
                        <p className="mt-1 text-[11px] text-rose-600">{errors.phone}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5A5041] mb-1">
                      Complete Address (House / Building / Street / Area) *
                    </label>
                    <textarea
                      name="street"
                      rows={2}
                      value={address.street}
                      onChange={(e) => updateField('street', e.target.value)}
                      placeholder="e.g. 204 Noor Manzil, Mohammad Ali Road"
                      className={`w-full px-3 py-2.5 rounded-xl bg-[#FDFBF7] border text-xs focus:outline-none resize-none ${
                        errors.street
                          ? 'border-rose-400 focus:border-rose-500'
                          : 'border-[#E2D1AA] focus:border-[#C89F3C]'
                      }`}
                    />
                    {errors.street && (
                      <p className="mt-1 text-[11px] text-rose-600">{errors.street}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5A5041] mb-1">
                      Landmark (Optional)
                    </label>
                    <input
                      type="text"
                      name="landmark"
                      value={address.landmark || ''}
                      onChange={(e) => updateField('landmark', e.target.value)}
                      placeholder="e.g. Near Jama Masjid"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA] text-xs focus:outline-none focus:border-[#C89F3C]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5A5041] mb-1">
                        City *
                      </label>
                      <input
                        type="text"
                        name="city"
                        value={address.city}
                        onChange={(e) => updateField('city', e.target.value)}
                        placeholder="e.g. Mumbai"
                        className={`w-full px-3 py-2.5 rounded-xl bg-[#FDFBF7] border text-xs focus:outline-none ${
                          errors.city
                            ? 'border-rose-400 focus:border-rose-500'
                            : 'border-[#E2D1AA] focus:border-[#C89F3C]'
                        }`}
                      />
                      {errors.city && (
                        <p className="mt-1 text-[11px] text-rose-600">{errors.city}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5A5041] mb-1">
                        State *
                      </label>
                      <input
                        type="text"
                        name="state"
                        value={address.state}
                        onChange={(e) => updateField('state', e.target.value)}
                        placeholder="e.g. Maharashtra"
                        className={`w-full px-3 py-2.5 rounded-xl bg-[#FDFBF7] border text-xs focus:outline-none ${
                          errors.state
                            ? 'border-rose-400 focus:border-rose-500'
                            : 'border-[#E2D1AA] focus:border-[#C89F3C]'
                        }`}
                      />
                      {errors.state && (
                        <p className="mt-1 text-[11px] text-rose-600">{errors.state}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5A5041] mb-1">
                        PIN Code *
                      </label>
                      <input
                        type="text"
                        name="pincode"
                        inputMode="numeric"
                        maxLength={6}
                        value={address.pincode}
                        onChange={(e) =>
                          updateField('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        placeholder="6-digit PIN"
                        className={`w-full px-3 py-2.5 rounded-xl bg-[#FDFBF7] border text-xs focus:outline-none ${
                          errors.pincode
                            ? 'border-rose-400 focus:border-rose-500'
                            : 'border-[#E2D1AA] focus:border-[#C89F3C]'
                        }`}
                      />
                      {errors.pincode && (
                        <p className="mt-1 text-[11px] text-rose-600">{errors.pincode}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5A5041] mb-1">
                      Delivery Note (Optional)
                    </label>
                    <input
                      type="text"
                      name="note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g. Need before Friday / Call before delivery"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#E2D1AA] text-xs focus:outline-none focus:border-[#C89F3C]"
                    />
                  </div>
                </div>
              </div>

              {/* Right: Order Summary & Confirm */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white rounded-3xl border border-[#E6D7B6] p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#F2E9D6] pb-3">
                    <h3 className="font-display text-base text-[#1A1611]">Order Summary</h3>
                    <span className="text-xs font-semibold text-[#8E6A18]">
                      {liveItems.reduce((s, i) => s + i.quantity, 0)} item(s)
                    </span>
                  </div>

                  <div className="space-y-3 sm:max-h-64 sm:overflow-y-auto sm:pr-1">
                    {liveItems.map((item) => (
                      <div key={item.key} className="flex gap-3 text-xs">
                        <img
                          src={item.product.image}
                          alt={item.product.title}
                          className="w-12 h-14 rounded-xl object-cover border border-[#EFE5D0] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-display font-medium text-[#1A1611] truncate">
                            {item.product.title}
                          </p>
                          <p className="text-[11px] text-[#756A58]">
                            Size {item.size}
                            {item.color ? ` • ${item.color}` : ''} × {item.quantity}
                          </p>
                        </div>
                        <span className="font-semibold text-[#8E6A18] shrink-0">
                          {item.product.price
                            ? `₹${(item.product.price * item.quantity).toLocaleString('en-IN')}`
                            : 'Ask Price'}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-[#F2E9D6] pt-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[#5A5041]">
                      <span className="inline-flex items-center gap-1.5">
                        <PackageCheck className="w-3.5 h-3.5 text-[#B68D2C]" />
                        Shipping
                      </span>
                      <span className="font-semibold text-[#1A1611]">{brand.shipping}</span>
                    </div>
                    {knownSubtotal > 0 && (
                      <div className="flex items-center justify-between text-sm font-bold text-[#1A1611] pt-1">
                        <span>Estimated Total</span>
                        <span className="text-[#8E6A18]">
                          ₹{knownSubtotal.toLocaleString('en-IN')}
                          {hasQuoteItems ? ' + Quote' : ''}
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={liveItems.length === 0 || hasOutOfStockConflict}
                    className="w-full py-3.5 rounded-full btn-royal-gold text-white text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Confirm &amp; Order on WhatsApp</span>
                  </button>

                  <div className="flex items-start gap-2 text-[11px] text-[#756A58] bg-[#FAF6ED] p-3 rounded-2xl border border-[#EFE5D0]">
                    <ShieldCheck className="w-4 h-4 text-[#B08727] shrink-0 mt-0.5" />
                    <span>
                      Your details &amp; Order Ref are saved for tracking, and WhatsApp opens
                      directly with {brand.whatsappDisplay} to finalize your order.
                    </span>
                  </div>

                  <div className="flex items-center justify-center gap-1.5 text-[10px] text-[#8E6A18]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Fill all * fields to confirm your order</span>
                  </div>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
