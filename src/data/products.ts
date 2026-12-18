import defaultStoreJson from './storeConfig.json';

export type ProductCategory = string;

export const DEFAULT_CATEGORIES: string[] = [
  'Jubba & Thobe',
  'Kurta & Pathani',
  'Taaj & Amama',
];

export interface Product {
  id: string;
  shortcode: string;
  title: string;
  category: string;
  fabric: string;
  sizes: string[];
  sizeStock?: Record<string, number>;
  codAvailable?: boolean;
  bottom?: string;
  colors?: string[];
  colorCount?: number;
  price: number | null;
  priceLabel: string;
  badge?: string;
  highlightNote?: string;
  shippingNote: string;
  dateLabel: string;
  image: string;
  instagramUrl: string;
  isReel?: boolean;
  viewsLabel?: string;
  caption: string;
}

export interface BrandInfo {
  name: string;
  arabicTitle: string;
  handle: string;
  instagramUrl: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  tagline: string;
  subTagline: string;
  tradeMode: string;
  shipping: string;
  address: string;
  stats: {
    followers: string;
    posts: string;
    topReelViews: string;
  };
}

export interface HeroConfig {
  headlinePrefix: string;
  headlineGold: string;
  subtitle: string;
  showcaseIds: string[];
}

export interface FabricItem {
  name: string;
  origin: string;
  description: string;
  count: string;
}

export interface ReelItem {
  shortcode: string;
  title: string;
  views: string;
  image: string;
  url: string;
}

export interface SizeGuideEntry {
  size: string;
  detail: string;
}

export interface SizeGuideSection {
  id: string;
  title: string;
  description?: string;
  entries: SizeGuideEntry[];
}

export interface SizeGuideConfig {
  title: string;
  subtitle: string;
  sections: SizeGuideSection[];
}

export interface StoreConfig {
  brand: BrandInfo;
  hero: HeroConfig;
  categories?: string[];
  sizeGuide?: SizeGuideConfig;
  fabrics: FabricItem[];
  products: Product[];
  reels: ReelItem[];
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'WhatsApp Direct' | 'Prepaid (UPI / Bank)' | 'Cash on Delivery (COD)';

export interface OrderItem {
  productId: string;
  title: string;
  fabric: string;
  image: string;
  size: string;
  color?: string;
  quantity: number;
  unitPrice: number | null;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface Order {
  id: string;
  createdAt: string;
  updatedAt: string;
  source?: 'WhatsApp' | 'Web';
  stockDeducted?: boolean;
  orderType: 'Retail' | 'Wholesale';
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  trackingNumber?: string;
  estimatedDelivery: string;
  customerNotes?: string;
  address: ShippingAddress;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  hasQuoteItems: boolean;
}

/** Generates a clean Al Noor Jubba WhatsApp order reference ID (ANJ-YYYYMMDD-XXXX). */
export function generateOrderRef(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ANJ-${y}${m}${day}-${rand}`;
}

/** Returns available stock count for a specific product size. */
export function getSizeStock(product: Product, size: string): number {
  if (!product.sizeStock) return 10;
  const val = product.sizeStock[size];
  return typeof val === 'number' ? Math.max(0, val) : 0;
}

/** Returns total available units across all sizes for a product. */
export function getTotalStock(product: Product): number {
  return product.sizes.reduce((sum, sz) => sum + getSizeStock(product, sz), 0);
}

/** Returns Amazon-style availability label and tone for a product size. */
export function getSizeAvailability(product: Product, size: string): {
  stock: number;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
  label: string;
} {
  const stock = getSizeStock(product, size);
  if (stock <= 0) {
    return {
      stock: 0,
      status: 'out_of_stock',
      label: `Currently unavailable in Size ${size}`,
    };
  }
  if (stock <= 4) {
    return {
      stock,
      status: 'low_stock',
      label: `Only ${stock} left in stock — order soon`,
    };
  }
  return {
    stock,
    status: 'in_stock',
    label: `In Stock (${stock} available)`,
  };
}

/** Returns unique store categories, keeping configured order plus any category used on products. */
export function getStoreCategories(store: StoreConfig): string[] {
  const base =
    Array.isArray(store.categories) && store.categories.length > 0
      ? store.categories
      : DEFAULT_CATEGORIES;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const cat of [...base, ...store.products.map((p) => p.category)]) {
    const clean = String(cat || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out.length > 0 ? out : [...DEFAULT_CATEGORIES];
}

export const DEFAULT_SIZE_GUIDE: SizeGuideConfig = {
  title: 'Al Noor Jubba Size Guide',
  subtitle: 'Authentic sizing across our Thobes, Kurtas, Pathanis & Taaj',
  sections: [
    {
      id: 'jubba',
      title: '1. Arbi, Omani & Yamni Jubba / Thobe (Length Based)',
      entries: [
        { size: '50', detail: '5\'2" – 5\'4"' },
        { size: '52', detail: '5\'5" – 5\'6"' },
        { size: '54', detail: '5\'7" – 5\'9"' },
        { size: '56', detail: '5\'10" – 6\'0"' },
        { size: '58', detail: '6\'1" +' },
      ],
    },
    {
      id: 'kurta',
      title: '2. Kurta & Pathani Sets (Chest Size)',
      entries: [
        { size: '36', detail: 'XS / Slim' },
        { size: '38', detail: 'Small' },
        { size: '40', detail: 'Medium' },
        { size: '42', detail: 'Large' },
        { size: '44', detail: 'XL' },
        { size: '46', detail: 'XXL' },
      ],
    },
    {
      id: 'taaj',
      title: '3. Mufti Salman Azhari Taaj & Amama',
      description:
        'Taaj Cap Sizes: 21, 21.5, 22, 22.5 inches head circumference • Double-Shaded Amama Length: 4 Meters',
      entries: [],
    },
  ],
};

/** Returns configured Size Guide or falls back to default sections. */
export function getStoreSizeGuide(store: StoreConfig): SizeGuideConfig {
  const sg = store.sizeGuide;
  if (!sg || !Array.isArray(sg.sections) || sg.sections.length === 0) {
    return DEFAULT_SIZE_GUIDE;
  }
  return {
    title: sg.title?.trim() || DEFAULT_SIZE_GUIDE.title,
    subtitle: sg.subtitle?.trim() || DEFAULT_SIZE_GUIDE.subtitle,
    sections: sg.sections.map((sec, idx) => ({
      id: sec.id || `sec-${idx + 1}`,
      title: sec.title || `Section ${idx + 1}`,
      description: sec.description,
      entries: Array.isArray(sec.entries) ? sec.entries : [],
    })),
  };
}

export const DEFAULT_STORE_CONFIG = defaultStoreJson as unknown as StoreConfig;

export const BRAND_INFO = DEFAULT_STORE_CONFIG.brand;
export const FABRICS = DEFAULT_STORE_CONFIG.fabrics;
export const PRODUCTS = DEFAULT_STORE_CONFIG.products;
export const FEATURED_REELS = DEFAULT_STORE_CONFIG.reels;
