import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  BrandInfo,
  DEFAULT_CATEGORIES,
  DEFAULT_STORE_CONFIG,
  FabricItem,
  getSizeStock,
  getStoreCategories,
  HeroConfig,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  ReelItem,
  ShippingAddress,
  SizeGuideConfig,
  StoreConfig,
} from '../data/products';

const STORAGE_KEY = 'al-noor-jubba-store-v3';
const LOCAL_ORDERS_KEY = 'al-noor-jubba-orders-v1';
const ADMIN_TOKEN_KEY = 'al-noor-admin-token';
const DEFAULT_ADMIN_HASH = '8e9d5f3c1a437fafbaa3911a594a1ab4ab7dbdfda721913a72dce0eea148b046';

function readLocalOrders(): Order[] {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Order[]) : [];
  } catch {
    return [];
  }
}

function writeLocalOrders(orders: Order[]): void {
  try {
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // ignore
  }
}

function isJsonResponse(resp: Response): boolean {
  const ct = resp.headers.get('content-type') || '';
  return ct.includes('application/json');
}

function getStoredAdminToken(): string {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

async function sha256HexBrowser(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface PlaceOrderInput {
  orderType: 'Retail' | 'Wholesale';
  paymentMethod: PaymentMethod;
  customerNotes?: string;
  address: ShippingAddress;
  items: Array<{
    productId: string;
    size: string;
    color?: string;
    quantity: number;
  }>;
}

interface StoreContextValue {
  store: StoreConfig;
  updateBrand: (patch: Partial<BrandInfo>) => void;
  updateHero: (patch: Partial<HeroConfig>) => void;
  updateSizeGuide: (sizeGuide: SizeGuideConfig) => void;
  updateFabric: (index: number, patch: Partial<FabricItem>) => void;
  updateReel: (index: number, patch: Partial<ReelItem>) => void;
  upsertProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  addCategory: (name: string) => { ok: boolean; error?: string };
  renameCategory: (oldName: string, newName: string) => { ok: boolean; error?: string };
  deleteCategory: (name: string, reassignTo?: string) => { ok: boolean; error?: string };
  toggleShowcaseId: (id: string) => void;
  uploadImageFile: (file: File) => Promise<string>;
  saveToDisk: () => Promise<{ ok: boolean; mode: 'disk' | 'browser'; message: string }>;
  resetToDefaults: () => void;
  importConfigJson: (raw: string) => { ok: boolean; error?: string };
  refreshStoreFromServer: () => Promise<void>;
  placeOrder: (input: PlaceOrderInput) => Promise<{ ok: boolean; order?: Order; error?: string }>;
  logWhatsAppOrder: (input: {
    orderId: string;
    note?: string;
    address?: Partial<ShippingAddress>;
    items: Array<{ productId: string; size: string; color?: string; quantity: number }>;
  }) => void;
  fetchAdminOrders: () => Promise<Order[]>;
  updateAdminOrder: (
    orderId: string,
    status: OrderStatus,
    trackingNumber?: string
  ) => Promise<{
    ok: boolean;
    order?: Order;
    stockAction?: 'deducted' | 'restored' | 'none';
    error?: string;
  }>;
  deleteAdminOrder: (orderId: string) => Promise<{ ok: boolean; error?: string }>;
  updateProductInventory: (
    productId: string,
    sizeStock: Record<string, number>,
    codAvailable: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  adminAuthenticated: boolean;
  adminAuthChecking: boolean;
  checkAdminSession: () => Promise<boolean>;
  loginAdmin: (password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  changeAdminPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; message?: string; error?: string }>;
  cloudSyncWarning: string | null;
  hasLocalEdits: boolean;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function loadInitialStore(): { config: StoreConfig; hasLocal: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoreConfig>;
      if (parsed && parsed.brand && parsed.hero && Array.isArray(parsed.products)) {
        return {
          config: {
            brand: { ...DEFAULT_STORE_CONFIG.brand, ...parsed.brand },
            hero: { ...DEFAULT_STORE_CONFIG.hero, ...parsed.hero },
            categories: Array.isArray(parsed.categories)
              ? parsed.categories
              : DEFAULT_STORE_CONFIG.categories || DEFAULT_CATEGORIES,
            fabrics: Array.isArray(parsed.fabrics) ? parsed.fabrics : DEFAULT_STORE_CONFIG.fabrics,
            products: parsed.products,
            reels: Array.isArray(parsed.reels) ? parsed.reels : DEFAULT_STORE_CONFIG.reels,
          },
          hasLocal: true,
        };
      }
    }
  } catch {
    // Ignore corrupt localStorage
  }
  return { config: DEFAULT_STORE_CONFIG, hasLocal: false };
}

async function compressImageToDataUrl(file: File, maxDim = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initial] = useState(loadInitialStore);
  const [store, setStore] = useState<StoreConfig>(initial.config);
  const [hasLocalEdits, setHasLocalEdits] = useState<boolean>(initial.hasLocal);
  const [adminAuthenticated, setAdminAuthenticated] = useState<boolean>(false);
  const [adminAuthChecking, setAdminAuthChecking] = useState<boolean>(false);
  const [cloudSyncWarning, setCloudSyncWarning] = useState<string | null>(null);
  const syncTimerRef = useRef<number | null>(null);

  const authHeaders = useCallback((): Record<string, string> => {
    const token = getStoredAdminToken();
    return token ? { 'x-admin-token': token } : {};
  }, []);

  const checkAdminSession = useCallback(async (): Promise<boolean> => {
    const token = getStoredAdminToken();
    if (!token) {
      setAdminAuthenticated(false);
      return false;
    }
    setAdminAuthChecking(true);
    try {
      const resp = await fetch('/api/admin/session', {
        headers: { 'x-admin-token': token },
      });
      if (isJsonResponse(resp)) {
        const data = (await resp.json()) as { ok?: boolean; authenticated?: boolean };
        const valid = Boolean(resp.ok && data.ok && data.authenticated);
        if (!valid) {
          try {
            sessionStorage.removeItem(ADMIN_TOKEN_KEY);
          } catch {
            // ignore
          }
        }
        setAdminAuthenticated(valid);
        return valid;
      }
      // Static deploy mode: accept valid non-empty session token
      const validStatic = token.startsWith('static-');
      setAdminAuthenticated(validStatic);
      return validStatic;
    } catch {
      const validStatic = token.startsWith('static-');
      setAdminAuthenticated(validStatic);
      return validStatic;
    } finally {
      setAdminAuthChecking(false);
    }
  }, []);

  const loginAdmin = async (
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const trimmed = password.trim();
    if (!trimmed) {
      return { ok: false, error: 'Please enter admin password.' };
    }
    try {
      const resp = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (isJsonResponse(resp)) {
        const data = (await resp.json()) as {
          ok?: boolean;
          token?: string;
          missingBinding?: boolean;
          error?: string;
        };
        if (resp.status === 503 && data.missingBinding) {
          setCloudSyncWarning(
            'Cloudflare D1 database ("DB") abhi bind nahi hua hai. Cross-device live Orders & Stock sync ke liye Cloudflare Pages -> Settings -> Bindings me D1 database ("DB") add karein.'
          );
        } else if (resp.ok || resp.status === 401) {
          if (resp.ok && data.ok && data.token) {
            try {
              sessionStorage.setItem(ADMIN_TOKEN_KEY, data.token);
            } catch {
              // ignore
            }
            setCloudSyncWarning(null);
            setAdminAuthenticated(true);
            return { ok: true };
          }
          return { ok: false, error: data.error || 'Incorrect admin password.' };
        }
      }
    } catch {
      // Static hosting fallback below
    }

    const expectedHash =
      (import.meta.env.VITE_ADMIN_PASSWORD_HASH as string | undefined) || DEFAULT_ADMIN_HASH;
    const inputHash = await sha256HexBrowser(password);
    if (inputHash === expectedHash.toLowerCase()) {
      try {
        sessionStorage.setItem(ADMIN_TOKEN_KEY, `static-${Date.now()}`);
      } catch {
        // ignore
      }
      setAdminAuthenticated(true);
      return { ok: true };
    }
    return { ok: false, error: 'Incorrect admin password.' };
  };

  const logoutAdmin = async () => {
    const token = getStoredAdminToken();
    try {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    } catch {
      // ignore
    }
    setAdminAuthenticated(false);
    if (token && !token.startsWith('static-')) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { 'x-admin-token': token },
        });
      } catch {
        // ignore
      }
    }
  };

  const changeAdminPassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; message?: string; error?: string }> => {
    try {
      const resp = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (isJsonResponse(resp)) {
        const data = (await resp.json()) as {
          ok?: boolean;
          message?: string;
          error?: string;
        };
        if (resp.status === 401 && data.error?.includes('Unauthorized')) {
          setAdminAuthenticated(false);
        }
        if (resp.ok && data.ok) {
          return { ok: true, message: data.message || 'Admin password updated!' };
        }
        return { ok: false, error: data.error || 'Could not update password.' };
      }
    } catch {
      // fallback
    }
    return {
      ok: false,
      error: 'Password updates require the local/server backend running.',
    };
  };

  const refreshStoreFromServer = useCallback(async () => {
    try {
      const resp = await fetch('/api/store', { cache: 'no-store' });
      if (resp.ok && isJsonResponse(resp)) {
        const data = (await resp.json()) as { ok?: boolean; store?: StoreConfig };
        if (data.ok && data.store) {
          setStore(data.store);
          setHasLocalEdits(false);
        }
      }
    } catch {
      // Static deploy fallback: keep local store
    }
  }, []);

  useEffect(() => {
    void refreshStoreFromServer();
  }, [refreshStoreFromServer]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota errors
    }
  }, [store]);

  const syncStoreNow = useCallback(
    async (configToSave: StoreConfig) => {
      try {
        const resp = await fetch('/api/save-store', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders() },
          body: JSON.stringify(configToSave),
        });
        if (resp.ok && isJsonResponse(resp)) {
          setHasLocalEdits(false);
          return true;
        }
      } catch {
        // Static deploy fallback
      }
      return false;
    },
    [authHeaders]
  );

  const mutate = (updater: (prev: StoreConfig) => StoreConfig) => {
    setHasLocalEdits(true);
    setStore((prev) => {
      const next = updater(prev);
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(() => {
        void syncStoreNow(next);
      }, 350);
      return next;
    });
  };

  const updateBrand = (patch: Partial<BrandInfo>) => {
    mutate((prev) => ({
      ...prev,
      brand: { ...prev.brand, ...patch },
    }));
  };

  const updateHero = (patch: Partial<HeroConfig>) => {
    mutate((prev) => ({
      ...prev,
      hero: { ...prev.hero, ...patch },
    }));
  };

  const updateSizeGuide = (sizeGuide: SizeGuideConfig) => {
    mutate((prev) => ({ ...prev, sizeGuide }));
  };

  const updateFabric = (index: number, patch: Partial<FabricItem>) => {
    mutate((prev) => ({
      ...prev,
      fabrics: prev.fabrics.map((f, i) => (i === index ? { ...f, ...patch } : f)),
    }));
  };

  const updateReel = (index: number, patch: Partial<ReelItem>) => {
    mutate((prev) => ({
      ...prev,
      reels: prev.reels.map((r, i) => (i === index ? { ...r, ...patch } : r)),
    }));
  };

  const upsertProduct = (product: Product) => {
    mutate((prev) => {
      const exists = prev.products.some((p) => p.id === product.id);
      return {
        ...prev,
        products: exists
          ? prev.products.map((p) => (p.id === product.id ? product : p))
          : [product, ...prev.products],
      };
    });
  };

  const deleteProduct = (id: string) => {
    mutate((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
      hero: {
        ...prev.hero,
        showcaseIds: prev.hero.showcaseIds.filter((sid) => sid !== id),
      },
    }));
  };

  const addCategory = (name: string): { ok: boolean; error?: string } => {
    const clean = name.trim();
    if (!clean) return { ok: false, error: 'Category name is required.' };
    const existing = getStoreCategories(store);
    if (existing.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      return { ok: false, error: `Category "${clean}" already exists.` };
    }
    mutate((prev) => ({
      ...prev,
      categories: [...getStoreCategories(prev), clean],
    }));
    return { ok: true };
  };

  const renameCategory = (oldName: string, newName: string): { ok: boolean; error?: string } => {
    const clean = newName.trim();
    if (!clean) return { ok: false, error: 'New category name is required.' };
    const existing = getStoreCategories(store);
    if (
      clean.toLowerCase() !== oldName.toLowerCase() &&
      existing.some((c) => c.toLowerCase() === clean.toLowerCase())
    ) {
      return { ok: false, error: `Category "${clean}" already exists.` };
    }
    mutate((prev) => ({
      ...prev,
      categories: getStoreCategories(prev).map((c) => (c === oldName ? clean : c)),
      products: prev.products.map((p) =>
        p.category === oldName ? { ...p, category: clean } : p
      ),
    }));
    return { ok: true };
  };

  const deleteCategory = (
    name: string,
    reassignTo?: string
  ): { ok: boolean; error?: string } => {
    const existing = getStoreCategories(store);
    const remaining = existing.filter((c) => c !== name);
    if (remaining.length === 0) {
      return { ok: false, error: 'At least one category must remain in the catalog.' };
    }
    const fallbackCat =
      reassignTo && remaining.includes(reassignTo) ? reassignTo : remaining[0];
    mutate((prev) => {
      const rem = getStoreCategories(prev).filter((c) => c !== name);
      const target = reassignTo && rem.includes(reassignTo) ? reassignTo : rem[0];
      return {
        ...prev,
        categories: rem,
        products: prev.products.map((p) =>
          p.category === name ? { ...p, category: target || fallbackCat } : p
        ),
      };
    });
    return { ok: true };
  };

  const toggleShowcaseId = (id: string) => {
    mutate((prev) => {
      const exists = prev.hero.showcaseIds.includes(id);
      const next = exists
        ? prev.hero.showcaseIds.filter((sid) => sid !== id)
        : [...prev.hero.showcaseIds, id];
      return {
        ...prev,
        hero: {
          ...prev.hero,
          showcaseIds: next.length > 0 ? next : [id],
        },
      };
    });
  };

  const uploadImageFile = async (file: File): Promise<string> => {
    const dataUrl = await compressImageToDataUrl(file);
    try {
      const resp = await fetch('/api/upload-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      if (resp.ok && isJsonResponse(resp)) {
        const json = (await resp.json()) as { ok?: boolean; url?: string };
        if (json.ok && json.url) {
          return json.url;
        }
      }
    } catch {
      // Static fallback
    }
    return dataUrl;
  };

  const saveToDisk = async (): Promise<{
    ok: boolean;
    mode: 'disk' | 'browser';
    message: string;
  }> => {
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    const saved = await syncStoreNow(store);
    if (saved) {
      return {
        ok: true,
        mode: 'disk',
        message: 'Saved permanently to project files (storeConfig.json)!',
      };
    }
    return {
      ok: true,
      mode: 'browser',
      message: 'Saved in browser! (Use Export JSON if deploying on live hosting.)',
    };
  };

  const resetToDefaults = () => {
    localStorage.removeItem(STORAGE_KEY);
    setHasLocalEdits(false);
    setStore(DEFAULT_STORE_CONFIG);
    void syncStoreNow(DEFAULT_STORE_CONFIG);
  };

  const importConfigJson = (raw: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(raw) as Partial<StoreConfig>;
      if (!parsed || !parsed.brand || !parsed.hero || !Array.isArray(parsed.products)) {
        return { ok: false, error: 'Invalid backup file format' };
      }
      const next: StoreConfig = {
        brand: { ...DEFAULT_STORE_CONFIG.brand, ...parsed.brand },
        hero: { ...DEFAULT_STORE_CONFIG.hero, ...parsed.hero },
        categories: Array.isArray(parsed.categories) ? parsed.categories : DEFAULT_STORE_CONFIG.categories,
        sizeGuide: parsed.sizeGuide ?? DEFAULT_STORE_CONFIG.sizeGuide,
        fabrics: Array.isArray(parsed.fabrics) ? parsed.fabrics : DEFAULT_STORE_CONFIG.fabrics,
        products: parsed.products,
        reels: Array.isArray(parsed.reels) ? parsed.reels : DEFAULT_STORE_CONFIG.reels,
      };
      setHasLocalEdits(true);
      setStore(next);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON file' };
    }
  };

  const placeOrder = async (
    input: PlaceOrderInput
  ): Promise<{ ok: boolean; order?: Order; error?: string }> => {
    try {
      const resp = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        order?: Order;
        store?: StoreConfig;
        error?: string;
      };
      if (resp.ok && data.ok && data.order) {
        if (data.store) setStore(data.store);
        return { ok: true, order: data.order };
      }
      return { ok: false, error: data.error || 'Could not place order.' };
    } catch {
      return {
        ok: false,
        error: 'Backend server unreachable. Please make sure the server is running.',
      };
    }
  };

  const logWhatsAppOrder = (input: {
    orderId: string;
    note?: string;
    address?: Partial<ShippingAddress>;
    items: Array<{ productId: string; size: string; color?: string; quantity: number }>;
  }) => {
    const saveFallbackLead = () => {
      const verifiedItems: OrderItem[] = [];
      for (const reqItem of input.items) {
        const product = store.products.find((p) => p.id === reqItem.productId);
        if (!product) continue;
        const qty = Math.max(1, Math.floor(Number(reqItem.quantity) || 1));
        verifiedItems.push({
          productId: product.id,
          title: product.title,
          fabric: product.fabric,
          image: product.image,
          size: reqItem.size || product.sizes[0] || 'Standard',
          color: reqItem.color,
          quantity: qty,
          unitPrice: product.price,
        });
      }
      if (verifiedItems.length === 0) return;
      const subtotal = verifiedItems.reduce(
        (sum, item) => sum + (item.unitPrice ? item.unitPrice * item.quantity : 0),
        0
      );
      const nowIso = new Date().toISOString();
      const addr = input.address;
      const lead: Order = {
        id: input.orderId,
        createdAt: nowIso,
        updatedAt: nowIso,
        source: 'WhatsApp',
        stockDeducted: false,
        orderType: 'Retail',
        paymentMethod: 'WhatsApp Direct',
        status: 'Pending',
        estimatedDelivery: '4–7 days across India',
        customerNotes: input.note?.trim() || undefined,
        address: {
          fullName: addr?.fullName?.trim() || 'WhatsApp Customer',
          phone: addr?.phone?.replace(/\D/g, '').slice(-10) || '',
          street:
            addr?.street?.trim() ||
            input.note?.trim() ||
            'Ordered directly via WhatsApp Chat',
          landmark: addr?.landmark?.trim() || undefined,
          city: addr?.city?.trim() || '',
          state: addr?.state?.trim() || '',
          pincode: addr?.pincode?.trim() || '',
        },
        items: verifiedItems,
        subtotal,
        shippingFee: 0,
        total: subtotal,
        hasQuoteItems: verifiedItems.some((item) => item.unitPrice === null),
      };
      const existing = readLocalOrders();
      if (!existing.some((o) => o.id === lead.id)) {
        writeLocalOrders([lead, ...existing]);
      }
    };

    try {
      void fetch('/api/whatsapp-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        keepalive: true,
      })
        .then(async (resp) => {
          if (!isJsonResponse(resp)) {
            saveFallbackLead();
            return;
          }
          if (resp.status === 503) {
            saveFallbackLead();
          }
        })
        .catch(() => {
          saveFallbackLead();
        });
    } catch {
      saveFallbackLead();
    }
  };

  const fetchAdminOrders = useCallback(async (): Promise<Order[]> => {
    try {
      const resp = await fetch('/api/admin/orders', { headers: authHeaders() });
      if (isJsonResponse(resp)) {
        const data = (await resp.json()) as {
          ok?: boolean;
          orders?: Order[];
          missingBinding?: boolean;
        };
        if (resp.status === 503 && data.missingBinding) {
          setCloudSyncWarning(
            'Cloudflare D1 database ("DB") abhi bind nahi hua hai. Cross-device live Orders & Stock sync ke liye Cloudflare Pages -> Settings -> Bindings me D1 database ("DB") add karein.'
          );
          return readLocalOrders();
        }
        if (resp.ok && data.ok && Array.isArray(data.orders)) return data.orders;
      }
    } catch {
      // Static fallback
    }
    return readLocalOrders();
  }, [authHeaders]);

  const updateAdminOrder = async (
    orderId: string,
    status: OrderStatus,
    trackingNumber?: string
  ): Promise<{
    ok: boolean;
    order?: Order;
    stockAction?: 'deducted' | 'restored' | 'none';
    error?: string;
  }> => {
    try {
      const resp = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ orderId, status, trackingNumber }),
      });
      if (isJsonResponse(resp)) {
        const data = (await resp.json()) as {
          ok?: boolean;
          order?: Order;
          store?: StoreConfig | null;
          stockAction?: 'deducted' | 'restored' | 'none';
          missingBinding?: boolean;
          error?: string;
        };
        if (resp.status !== 503 || !data.missingBinding) {
          if (resp.status === 401) setAdminAuthenticated(false);
          if (resp.ok && data.ok && data.order) {
            if (data.store) setStore(data.store);
            return { ok: true, order: data.order, stockAction: data.stockAction };
          }
          return { ok: false, error: data.error || 'Failed to update order.' };
        }
      }
    } catch {
      // Fall back to localOrders only when static/no DB
    }

    // Same-browser fallback when DB binding/server isn't attached yet
    const localOrders = readLocalOrders();
    const idx = localOrders.findIndex((o) => o.id === orderId);
    if (idx === -1) return { ok: false, error: 'Order not found.' };
    const prevOrder = localOrders[idx];
    const wasDeducted =
      prevOrder.stockDeducted !== undefined
        ? prevOrder.stockDeducted
        : prevOrder.status !== 'Cancelled';
    const shouldBeDeducted = status !== 'Cancelled' && status !== 'Pending';
    let nextDeducted = wasDeducted;
    let stockAction: 'deducted' | 'restored' | 'none' = 'none';

    if (!wasDeducted && shouldBeDeducted) {
      mutate((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          const orderedForProd = prevOrder.items.filter((i) => i.productId === p.id);
          if (orderedForProd.length === 0) return p;
          const nextStock = { ...(p.sizeStock || {}) };
          orderedForProd.forEach((it) => {
            nextStock[it.size] = Math.max(0, getSizeStock(p, it.size) - it.quantity);
          });
          return { ...p, sizeStock: nextStock };
        }),
      }));
      nextDeducted = true;
      stockAction = 'deducted';
    } else if (wasDeducted && status === 'Cancelled') {
      mutate((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          const orderedForProd = prevOrder.items.filter((i) => i.productId === p.id);
          if (orderedForProd.length === 0) return p;
          const nextStock = { ...(p.sizeStock || {}) };
          orderedForProd.forEach((it) => {
            nextStock[it.size] = getSizeStock(p, it.size) + it.quantity;
          });
          return { ...p, sizeStock: nextStock };
        }),
      }));
      nextDeducted = false;
      stockAction = 'restored';
    }

    const updatedOrder: Order = {
      ...prevOrder,
      status,
      stockDeducted: nextDeducted,
      trackingNumber:
        trackingNumber !== undefined ? trackingNumber.trim() || undefined : prevOrder.trackingNumber,
      updatedAt: new Date().toISOString(),
    };
    localOrders[idx] = updatedOrder;
    writeLocalOrders(localOrders);
    return { ok: true, order: updatedOrder, stockAction };
  };

  const deleteAdminOrder = async (
    orderId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const resp = await fetch(`/api/admin/orders?orderId=${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (isJsonResponse(resp)) {
        const data = (await resp.json()) as {
          ok?: boolean;
          missingBinding?: boolean;
          error?: string;
        };
        if (resp.status !== 503 || !data.missingBinding) {
          if (resp.status === 401) setAdminAuthenticated(false);
          if (resp.ok && data.ok) return { ok: true };
          return { ok: false, error: data.error || 'Failed to remove order.' };
        }
      }
    } catch {
      // fallback below
    }
    const remaining = readLocalOrders().filter((o) => o.id !== orderId);
    writeLocalOrders(remaining);
    return { ok: true };
  };

  const updateProductInventory = async (
    productId: string,
    sizeStock: Record<string, number>,
    codAvailable: boolean
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const resp = await fetch('/api/admin/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ productId, sizeStock, codAvailable }),
      });
      if (isJsonResponse(resp)) {
        const data = (await resp.json()) as {
          ok?: boolean;
          store?: StoreConfig;
          missingBinding?: boolean;
          error?: string;
        };
        if (resp.status !== 503 || !data.missingBinding) {
          if (resp.status === 401) {
            setAdminAuthenticated(false);
            return { ok: false, error: data.error || 'Session expired. Please login again.' };
          }
          if (resp.ok && data.ok && data.store) {
            setStore(data.store);
            return { ok: true };
          }
          return { ok: false, error: data.error || 'Inventory update failed.' };
        }
      }
    } catch {
      // Fallback for static hosting without local Node backend
    }
    mutate((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, sizeStock, codAvailable } : p
      ),
    }));
    return { ok: true };
  };

  return (
    <StoreContext.Provider
      value={{
        store,
        updateBrand,
        updateHero,
        updateSizeGuide,
        updateFabric,
        updateReel,
        upsertProduct,
        deleteProduct,
        addCategory,
        renameCategory,
        deleteCategory,
        toggleShowcaseId,
        uploadImageFile,
        saveToDisk,
        resetToDefaults,
        importConfigJson,
        refreshStoreFromServer,
        placeOrder,
        logWhatsAppOrder,
        fetchAdminOrders,
        updateAdminOrder,
        deleteAdminOrder,
        updateProductInventory,
        adminAuthenticated,
        adminAuthChecking,
        checkAdminSession,
        loginAdmin,
        logoutAdmin,
        changeAdminPassword,
        cloudSyncWarning,
        hasLocalEdits,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
