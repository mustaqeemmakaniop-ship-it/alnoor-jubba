import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type {
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  ShippingAddress,
  StoreConfig,
} from '../src/data/products';

const DATA_DIR = path.resolve(process.cwd(), 'src/data');
const STORE_PATH = path.join(DATA_DIR, 'storeConfig.json');
const ORDERS_PATH = path.join(DATA_DIR, 'orders.json');
const ADMIN_AUTH_PATH = path.resolve(process.cwd(), 'server/adminAuth.json');
const UPLOAD_DIR = path.resolve(process.cwd(), 'public/images/products');
const DEFAULT_ADMIN_HASH = '8e9d5f3c1a437fafbaa3911a594a1ab4ab7dbdfda721913a72dce0eea148b046';

const globalForAuth = globalThis as typeof globalThis & {
  __alNoorAdminTokens?: Set<string>;
};
const activeTokens: Set<string> =
  globalForAuth.__alNoorAdminTokens ?? (globalForAuth.__alNoorAdminTokens = new Set());

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function getExpectedPasswordHash(): string {
  const envPw = process.env.ADMIN_PASSWORD;
  if (envPw && envPw.length > 0) return sha256Hex(envPw);
  if (fs.existsSync(ADMIN_AUTH_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(ADMIN_AUTH_PATH, 'utf8')) as {
        passwordHash?: string;
      };
      if (parsed.passwordHash && /^[a-f0-9]{64}$/i.test(parsed.passwordHash)) {
        return parsed.passwordHash.toLowerCase();
      }
    } catch {
      // ignore
    }
  }
  return DEFAULT_ADMIN_HASH;
}

function verifyPassword(input: string): boolean {
  const candidate = Buffer.from(sha256Hex(input), 'utf8');
  const expected = Buffer.from(getExpectedPasswordHash(), 'utf8');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function getTokenFromReq(req: IncomingMessage): string {
  const headerToken = req.headers['x-admin-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) return headerToken.trim();
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

function isAdminAuthenticated(req: IncomingMessage): boolean {
  const token = getTokenFromReq(req);
  return Boolean(token && activeTokens.has(token));
}

function requireAdminAuth(req: IncomingMessage, res: ServerResponse): boolean {
  if (isAdminAuthenticated(req)) return true;
  sendJson(res, 401, { ok: false, error: 'Unauthorized. Please log in to Admin Panel.' });
  return false;
}

function readStoreFile(): StoreConfig {
  return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as StoreConfig;
}

function writeStoreFile(config: StoreConfig): void {
  fs.writeFileSync(STORE_PATH, JSON.stringify(config, null, 2) + '\n', 'utf8');
}

function readOrdersFile(): Order[] {
  if (!fs.existsSync(ORDERS_PATH)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(ORDERS_PATH, 'utf8'));
    return Array.isArray(parsed) ? (parsed as Order[]) : [];
  } catch {
    return [];
  }
}

function writeOrdersFile(orders: Order[]): void {
  fs.writeFileSync(ORDERS_PATH, JSON.stringify(orders, null, 2) + '\n', 'utf8');
}

export function readJsonBody(req: IncomingMessage, maxBytes = 12 * 1024 * 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '').slice(-10);
}

function computeEstimatedDelivery(): string {
  const now = new Date();
  const minDate = new Date(now.getTime() + 4 * 86400000);
  const maxDate = new Date(now.getTime() + 7 * 86400000);
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return `${fmt(minDate)} – ${fmt(maxDate)}`;
}

function generateOrderId(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ANJ-${y}${m}${day}-${rand}`;
}

function getStockForSize(product: Product, size: string): number {
  if (!product.sizeStock) return 10;
  const val = product.sizeStock[size];
  return typeof val === 'number' ? Math.max(0, val) : 0;
}

export async function handleStoreApiRequest(
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const pathname = urlObj.pathname;

  if (!pathname.startsWith('/api/')) return false;

  try {
    // 1. GET /api/store -> Live catalog + stock
    if (pathname === '/api/store' && req.method === 'GET') {
      const store = readStoreFile();
      sendJson(res, 200, { ok: true, store });
      return true;
    }

    // 2. POST /api/check-availability -> Amazon-style live size stock check
    if (pathname === '/api/check-availability' && req.method === 'POST') {
      const body = JSON.parse(await readJsonBody(req)) as {
        items?: Array<{ productId: string; size: string; quantity: number }>;
      };
      const store = readStoreFile();
      const results = (body.items || []).map((reqItem) => {
        const product = store.products.find((p) => p.id === reqItem.productId);
        if (!product) {
          return {
            productId: reqItem.productId,
            size: reqItem.size,
            available: 0,
            ok: false,
            message: 'Product not found',
          };
        }
        const available = getStockForSize(product, reqItem.size);
        const ok = available >= reqItem.quantity;
        return {
          productId: product.id,
          size: reqItem.size,
          available,
          ok,
          message:
            available === 0
              ? `Size ${reqItem.size} is currently out of stock`
              : available < reqItem.quantity
                ? `Only ${available} left in Size ${reqItem.size}`
                : available <= 4
                  ? `Only ${available} left in stock — order soon`
                  : 'In Stock',
        };
      });
      sendJson(res, 200, {
        ok: results.every((r) => r.ok),
        results,
      });
      return true;
    }

    // 3. POST /api/orders -> Atomic stock check, deduction & order creation
    if (pathname === '/api/orders' && req.method === 'POST') {
      const body = JSON.parse(await readJsonBody(req)) as {
        orderType?: 'Retail' | 'Wholesale';
        paymentMethod?: PaymentMethod;
        customerNotes?: string;
        address?: Partial<ShippingAddress>;
        items?: Array<{
          productId: string;
          size: string;
          color?: string;
          quantity: number;
        }>;
      };

      const addr = body.address;
      if (
        !addr?.fullName?.trim() ||
        !addr?.phone?.trim() ||
        !addr?.street?.trim() ||
        !addr?.city?.trim() ||
        !addr?.state?.trim() ||
        !addr?.pincode?.trim()
      ) {
        sendJson(res, 400, { ok: false, error: 'Please fill all required delivery address fields.' });
        return true;
      }

      const phoneDigits = normalizePhone(addr.phone);
      if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
        sendJson(res, 400, {
          ok: false,
          error: 'Please enter a valid 10-digit Indian mobile number.',
        });
        return true;
      }

      const pinDigits = addr.pincode.replace(/\D/g, '');
      if (!/^\d{6}$/.test(pinDigits)) {
        sendJson(res, 400, { ok: false, error: 'Please enter a valid 6-digit PIN code.' });
        return true;
      }

      if (!Array.isArray(body.items) || body.items.length === 0) {
        sendJson(res, 400, { ok: false, error: 'Your Royal Bag is empty.' });
        return true;
      }

      const store = readStoreFile();
      const paymentMethod: PaymentMethod =
        body.paymentMethod === 'Cash on Delivery (COD)'
          ? 'Cash on Delivery (COD)'
          : 'Prepaid (UPI / Bank)';

      // Aggregate requested quantity per (productId, size) so duplicate cart shades don't oversell
      const requestedMap = new Map<string, number>();
      const verifiedItems: OrderItem[] = [];

      for (const reqItem of body.items) {
        const product = store.products.find((p) => p.id === reqItem.productId);
        if (!product) {
          sendJson(res, 404, { ok: false, error: `Product no longer exists.` });
          return true;
        }
        const qty = Math.max(1, Math.floor(Number(reqItem.quantity) || 1));
        const key = `${product.id}__${reqItem.size}`;
        const newTotalReq = (requestedMap.get(key) || 0) + qty;
        requestedMap.set(key, newTotalReq);

        const available = getStockForSize(product, reqItem.size);
        if (available < newTotalReq) {
          sendJson(res, 409, {
            ok: false,
            error:
              available === 0
                ? `Sorry, "${product.title}" (Size ${reqItem.size}) just went Out of Stock.`
                : `Sorry, only ${available} unit(s) left for "${product.title}" in Size ${reqItem.size}.`,
          });
          return true;
        }

        if (paymentMethod === 'Cash on Delivery (COD)' && product.codAvailable === false) {
          sendJson(res, 400, {
            ok: false,
            error: `"${product.title}" is available on Prepaid (UPI / Bank) only.`,
          });
          return true;
        }

        verifiedItems.push({
          productId: product.id,
          title: product.title,
          fabric: product.fabric,
          image: product.image,
          size: reqItem.size,
          color: reqItem.color,
          quantity: qty,
          unitPrice: product.price,
        });
      }

      // Deduct stock atomically
      for (const [key, deductQty] of requestedMap.entries()) {
        const [productId, size] = key.split('__');
        const product = store.products.find((p) => p.id === productId);
        if (product) {
          if (!product.sizeStock) {
            product.sizeStock = {};
            for (const s of product.sizes) product.sizeStock[s] = 10;
          }
          product.sizeStock[size] = Math.max(0, getStockForSize(product, size) - deductQty);
        }
      }

      const subtotal = verifiedItems.reduce(
        (sum, item) => sum + (item.unitPrice ? item.unitPrice * item.quantity : 0),
        0
      );
      const hasQuoteItems = verifiedItems.some((item) => item.unitPrice === null);
      const shippingFee = paymentMethod === 'Cash on Delivery (COD)' && subtotal > 0 && subtotal < 1500 ? 60 : 0;

      const nowIso = new Date().toISOString();
      const order: Order = {
        id: generateOrderId(),
        createdAt: nowIso,
        updatedAt: nowIso,
        orderType: body.orderType === 'Wholesale' ? 'Wholesale' : 'Retail',
        paymentMethod,
        status: 'Pending',
        estimatedDelivery: computeEstimatedDelivery(),
        customerNotes: body.customerNotes?.trim() || undefined,
        address: {
          fullName: addr.fullName.trim(),
          phone: phoneDigits,
          street: addr.street.trim(),
          landmark: addr.landmark?.trim() || undefined,
          city: addr.city.trim(),
          state: addr.state.trim(),
          pincode: pinDigits,
        },
        items: verifiedItems,
        subtotal,
        shippingFee,
        total: subtotal + shippingFee,
        hasQuoteItems,
      };

      const orders = readOrdersFile();
      orders.unshift(order);
      writeStoreFile(store);
      writeOrdersFile(orders);

      sendJson(res, 201, { ok: true, order, store });
      return true;
    }

    // 3b. POST /api/whatsapp-orders -> Log Pending WhatsApp lead WITHOUT deducting stock yet
    if (pathname === '/api/whatsapp-orders' && req.method === 'POST') {
      const body = JSON.parse(await readJsonBody(req)) as {
        orderId?: string;
        note?: string;
        address?: {
          fullName?: string;
          phone?: string;
          street?: string;
          landmark?: string;
          city?: string;
          state?: string;
          pincode?: string;
        };
        items?: Array<{
          productId: string;
          size: string;
          color?: string;
          quantity: number;
        }>;
      };

      if (!Array.isArray(body.items) || body.items.length === 0) {
        sendJson(res, 400, { ok: false, error: 'No items specified.' });
        return true;
      }

      const store = readStoreFile();
      const verifiedItems: OrderItem[] = [];
      for (const reqItem of body.items) {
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

      if (verifiedItems.length === 0) {
        sendJson(res, 404, { ok: false, error: 'No valid products found.' });
        return true;
      }

      const orders = readOrdersFile();
      const requestedId = (body.orderId || '').trim().toUpperCase();
      const orderId =
        requestedId && /^ANJ-\d{8}-[A-Z0-9]{4,}$/.test(requestedId)
          ? requestedId
          : generateOrderId();

      const existing = orders.find((o) => o.id.toUpperCase() === orderId);
      if (existing) {
        sendJson(res, 200, { ok: true, order: existing });
        return true;
      }

      const subtotal = verifiedItems.reduce(
        (sum, item) => sum + (item.unitPrice ? item.unitPrice * item.quantity : 0),
        0
      );
      const nowIso = new Date().toISOString();
      const addr = body.address;
      const order: Order = {
        id: orderId,
        createdAt: nowIso,
        updatedAt: nowIso,
        source: 'WhatsApp',
        stockDeducted: false,
        orderType: 'Retail',
        paymentMethod: 'WhatsApp Direct',
        status: 'Pending',
        estimatedDelivery: computeEstimatedDelivery(),
        customerNotes: body.note?.trim() || undefined,
        address: {
          fullName: addr?.fullName?.trim() || 'WhatsApp Customer',
          phone: normalizePhone(addr?.phone || ''),
          street:
            addr?.street?.trim() ||
            body.note?.trim() ||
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

      orders.unshift(order);
      writeOrdersFile(orders);
      sendJson(res, 201, { ok: true, order });
      return true;
    }

    // 4. GET /api/orders/track?orderId=...&phone=...
    if (pathname === '/api/orders/track' && req.method === 'GET') {
      const orderId = (urlObj.searchParams.get('orderId') || '').trim().toUpperCase();
      const phone = normalizePhone(urlObj.searchParams.get('phone') || '');
      if (!orderId || phone.length < 10) {
        sendJson(res, 400, {
          ok: false,
          error: 'Enter both your Order ID (e.g. ANJ-...) and 10-digit Mobile Number.',
        });
        return true;
      }

      const orders = readOrdersFile();
      const found = orders.find(
        (o) => o.id.toUpperCase() === orderId && normalizePhone(o.address.phone) === phone
      );
      if (!found) {
        sendJson(res, 404, {
          ok: false,
          error: 'No order found matching that Order ID and Mobile Number.',
        });
        return true;
      }

      sendJson(res, 200, { ok: true, order: found });
      return true;
    }

    // 4b. Admin Authentication Endpoints (/api/admin/login, /session, /logout, /change-password)
    if (pathname === '/api/admin/login' && req.method === 'POST') {
      const body = JSON.parse(await readJsonBody(req)) as { password?: string };
      if (!body.password || !verifyPassword(body.password)) {
        sendJson(res, 401, { ok: false, error: 'Incorrect admin password.' });
        return true;
      }
      const token = crypto.randomBytes(24).toString('hex');
      activeTokens.add(token);
      sendJson(res, 200, { ok: true, token });
      return true;
    }

    if (pathname === '/api/admin/session' && req.method === 'GET') {
      sendJson(res, 200, { ok: true, authenticated: isAdminAuthenticated(req) });
      return true;
    }

    if (pathname === '/api/admin/logout' && req.method === 'POST') {
      const token = getTokenFromReq(req);
      if (token) activeTokens.delete(token);
      sendJson(res, 200, { ok: true });
      return true;
    }

    if (pathname === '/api/admin/change-password' && req.method === 'POST') {
      if (!requireAdminAuth(req, res)) return true;
      const body = JSON.parse(await readJsonBody(req)) as {
        currentPassword?: string;
        newPassword?: string;
      };
      if (!body.currentPassword || !verifyPassword(body.currentPassword)) {
        sendJson(res, 401, { ok: false, error: 'Current password is incorrect.' });
        return true;
      }
      const nextPw = String(body.newPassword || '').trim();
      if (nextPw.length < 6) {
        sendJson(res, 400, { ok: false, error: 'New password must be at least 6 characters.' });
        return true;
      }
      fs.writeFileSync(
        ADMIN_AUTH_PATH,
        JSON.stringify({ passwordHash: sha256Hex(nextPw), updatedAt: new Date().toISOString() }, null, 2) + '\n',
        'utf8'
      );
      sendJson(res, 200, { ok: true, message: 'Admin password updated!' });
      return true;
    }

    // 5. GET /api/admin/orders -> All orders for Royal Studio Admin
    if (pathname === '/api/admin/orders' && req.method === 'GET') {
      if (!requireAdminAuth(req, res)) return true;
      const orders = readOrdersFile();
      sendJson(res, 200, { ok: true, orders });
      return true;
    }

    // 6. PATCH /api/admin/orders -> Confirm/Update status (deducts stock on Confirm, restores on Cancel)
    if (pathname === '/api/admin/orders' && req.method === 'PATCH') {
      if (!requireAdminAuth(req, res)) return true;
      const body = JSON.parse(await readJsonBody(req)) as {
        orderId?: string;
        status?: OrderStatus;
        trackingNumber?: string;
      };
      if (!body.orderId) {
        sendJson(res, 400, { ok: false, error: 'Missing orderId' });
        return true;
      }

      const orders = readOrdersFile();
      const idx = orders.findIndex((o) => o.id === body.orderId);
      if (idx === -1) {
        sendJson(res, 404, { ok: false, error: 'Order not found' });
        return true;
      }

      const prevOrder = orders[idx];
      const nextStatus = body.status || prevOrder.status;
      const wasDeducted =
        prevOrder.stockDeducted !== undefined
          ? prevOrder.stockDeducted
          : prevOrder.status !== 'Cancelled';
      const shouldBeDeducted = nextStatus !== 'Cancelled' && nextStatus !== 'Pending';

      let nextDeducted = wasDeducted;
      let updatedStore: StoreConfig | null = null;
      let stockAction: 'deducted' | 'restored' | 'none' = 'none';

      if (!wasDeducted && shouldBeDeducted) {
        const store = readStoreFile();
        const neededMap = new Map<string, number>();
        for (const item of prevOrder.items) {
          const key = `${item.productId}__${item.size}`;
          neededMap.set(key, (neededMap.get(key) || 0) + item.quantity);
        }

        for (const [key, qty] of neededMap.entries()) {
          const [pid, sz] = key.split('__');
          const product = store.products.find((p) => p.id === pid);
          if (!product) {
            sendJson(res, 404, { ok: false, error: 'One of the ordered products no longer exists.' });
            return true;
          }
          const available = getStockForSize(product, sz);
          if (available < qty) {
            sendJson(res, 409, {
              ok: false,
              error: `Cannot confirm: only ${available} left for "${product.title}" (Size ${sz}).`,
            });
            return true;
          }
        }

        for (const [key, qty] of neededMap.entries()) {
          const [pid, sz] = key.split('__');
          const product = store.products.find((p) => p.id === pid);
          if (product) {
            if (!product.sizeStock) {
              product.sizeStock = {};
              for (const s of product.sizes) product.sizeStock[s] = 10;
            }
            product.sizeStock[sz] = Math.max(0, getStockForSize(product, sz) - qty);
          }
        }

        writeStoreFile(store);
        updatedStore = store;
        nextDeducted = true;
        stockAction = 'deducted';
      } else if (wasDeducted && nextStatus === 'Cancelled') {
        const store = readStoreFile();
        for (const item of prevOrder.items) {
          const product = store.products.find((p) => p.id === item.productId);
          if (product) {
            if (!product.sizeStock) product.sizeStock = {};
            product.sizeStock[item.size] =
              getStockForSize(product, item.size) + item.quantity;
          }
        }
        writeStoreFile(store);
        updatedStore = store;
        nextDeducted = false;
        stockAction = 'restored';
      }

      const updatedOrder: Order = {
        ...prevOrder,
        status: nextStatus,
        stockDeducted: nextDeducted,
        trackingNumber:
          body.trackingNumber !== undefined
            ? body.trackingNumber.trim() || undefined
            : prevOrder.trackingNumber,
        updatedAt: new Date().toISOString(),
      };
      orders[idx] = updatedOrder;
      writeOrdersFile(orders);

      sendJson(res, 200, { ok: true, order: updatedOrder, store: updatedStore, stockAction });
      return true;
    }

    // 6b. DELETE /api/admin/orders?orderId=... -> Remove unconfirmed Pending/Cancelled lead
    if (pathname === '/api/admin/orders' && req.method === 'DELETE') {
      if (!requireAdminAuth(req, res)) return true;
      const orderId = (urlObj.searchParams.get('orderId') || '').trim();
      if (!orderId) {
        sendJson(res, 400, { ok: false, error: 'Missing orderId' });
        return true;
      }
      const orders = readOrdersFile();
      const target = orders.find((o) => o.id === orderId);
      if (!target) {
        sendJson(res, 404, { ok: false, error: 'Order not found' });
        return true;
      }
      const wasDeducted =
        target.stockDeducted !== undefined
          ? target.stockDeducted
          : target.status !== 'Cancelled';
      if (wasDeducted) {
        sendJson(res, 400, {
          ok: false,
          error: 'Cancel the confirmed order first to restore stock before deleting.',
        });
        return true;
      }
      writeOrdersFile(orders.filter((o) => o.id !== orderId));
      sendJson(res, 200, { ok: true });
      return true;
    }

    // 7. POST /api/admin/inventory -> Direct per-size stock update
    if (pathname === '/api/admin/inventory' && req.method === 'POST') {
      if (!requireAdminAuth(req, res)) return true;
      const body = JSON.parse(await readJsonBody(req)) as {
        productId?: string;
        sizeStock?: Record<string, number>;
        codAvailable?: boolean;
      };
      if (!body.productId) {
        sendJson(res, 400, { ok: false, error: 'Missing productId' });
        return true;
      }
      const store = readStoreFile();
      const product = store.products.find((p) => p.id === body.productId);
      if (!product) {
        sendJson(res, 404, { ok: false, error: 'Product not found' });
        return true;
      }
      if (body.sizeStock) {
        const sanitized: Record<string, number> = {};
        for (const [sz, qty] of Object.entries(body.sizeStock)) {
          sanitized[sz] = Math.max(0, Math.floor(Number(qty) || 0));
        }
        product.sizeStock = sanitized;
      }
      if (typeof body.codAvailable === 'boolean') {
        product.codAvailable = body.codAvailable;
      }
      writeStoreFile(store);
      sendJson(res, 200, { ok: true, product, store });
      return true;
    }

    // 8. POST /api/save-store -> Full studio config disk persistence
    if (pathname === '/api/save-store' && req.method === 'POST') {
      if (!requireAdminAuth(req, res)) return true;
      const parsed = JSON.parse(await readJsonBody(req)) as StoreConfig;
      if (!parsed || !parsed.brand || !parsed.hero || !Array.isArray(parsed.products)) {
        sendJson(res, 400, { ok: false, error: 'Invalid store config payload' });
        return true;
      }
      writeStoreFile(parsed);
      sendJson(res, 200, { ok: true, path: 'src/data/storeConfig.json' });
      return true;
    }

    // 9. POST /api/upload-image -> Save uploaded product image to public/images/products/
    if (pathname === '/api/upload-image' && req.method === 'POST') {
      if (!requireAdminAuth(req, res)) return true;
      const { filename, dataUrl } = JSON.parse(await readJsonBody(req)) as {
        filename?: string;
        dataUrl?: string;
      };
      if (!filename || !dataUrl || typeof dataUrl !== 'string') {
        sendJson(res, 400, { ok: false, error: 'Missing filename or dataUrl' });
        return true;
      }
      const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
      if (!match) {
        sendJson(res, 400, { ok: false, error: 'Only PNG, JPG, or WEBP images allowed' });
        return true;
      }
      const extFromMime = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
      const base =
        path
          .basename(filename, path.extname(filename))
          .replace(/[^a-zA-Z0-9_-]/g, '-')
          .slice(0, 48) || 'product';
      const safeName = `${base}-${Date.now()}.${extFromMime}`;
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      fs.writeFileSync(path.join(UPLOAD_DIR, safeName), Buffer.from(match[2], 'base64'));
      sendJson(res, 200, { ok: true, url: `/images/products/${safeName}` });
      return true;
    }

    sendJson(res, 404, { ok: false, error: 'API endpoint not found' });
    return true;
  } catch (err) {
    sendJson(res, 500, {
      ok: false,
      error: err instanceof Error ? err.message : 'Server error',
    });
    return true;
  }
}
