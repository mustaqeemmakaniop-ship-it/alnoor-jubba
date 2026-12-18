import defaultStoreJson from '../../src/data/storeConfig.json';
import type {
  Order,
  OrderItem,
  OrderStatus,
  Product,
  StoreConfig,
} from '../../src/data/products';

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
}

interface Env {
  DB?: D1Database;
  ADMIN_PASSWORD?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const DEFAULT_ADMIN_HASH =
  '8e9d5f3c1a437fafbaa3911a594a1ab4ab7dbdfda721913a72dce0eea148b046';

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomTokenHex(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function computeEstimatedDelivery(): string {
  const now = Date.now();
  const fmt = (ms: number) =>
    new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return `${fmt(now + 4 * 86400000)} – ${fmt(now + 7 * 86400000)}`;
}

function generateOrderId(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ANJ-${y}${m}${day}-${rand}`;
}

function normalizePhone(raw: string): string {
  return String(raw || '').replace(/\D/g, '').slice(-10);
}

function getStockForSize(product: Product, size: string): number {
  if (!product.sizeStock) return 10;
  const val = product.sizeStock[size];
  return typeof val === 'number' ? Math.max(0, val) : 0;
}

async function ensureSchemaAndSeed(db: D1Database): Promise<void> {
  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS kv_store (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS admin_sessions (
        token TEXT PRIMARY KEY,
        expires_at INTEGER NOT NULL
      )`
    ),
    db
      .prepare(
        `INSERT OR IGNORE INTO kv_store (key, value_json, updated_at) VALUES (?, ?, ?)`
      )
      .bind('store', JSON.stringify(defaultStoreJson), new Date().toISOString()),
    db
      .prepare(
        `INSERT OR IGNORE INTO kv_store (key, value_json, updated_at) VALUES (?, ?, ?)`
      )
      .bind('orders', '[]', new Date().toISOString()),
  ]);
}

async function readKvJson<T>(db: D1Database, key: string, fallback: T): Promise<T> {
  const row = await db
    .prepare('SELECT value_json FROM kv_store WHERE key = ?')
    .bind(key)
    .first<{ value_json: string }>();
  if (!row) return fallback;
  try {
    return JSON.parse(row.value_json) as T;
  } catch {
    return fallback;
  }
}

async function writeKvJson(db: D1Database, key: string, value: unknown): Promise<void> {
  await db
    .prepare(
      `INSERT INTO kv_store (key, value_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    )
    .bind(key, JSON.stringify(value), new Date().toISOString())
    .run();
}

async function getExpectedHash(db: D1Database, env: Env): Promise<string> {
  if (env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.length > 0) {
    return sha256Hex(env.ADMIN_PASSWORD);
  }
  const authRow = await readKvJson<{ passwordHash?: string }>(db, 'admin_auth', {});
  if (authRow.passwordHash && /^[a-f0-9]{64}$/i.test(authRow.passwordHash)) {
    return authRow.passwordHash.toLowerCase();
  }
  return DEFAULT_ADMIN_HASH;
}

function getTokenFromReq(request: Request): string {
  const h = request.headers.get('x-admin-token');
  if (h && h.trim()) return h.trim();
  const auth = request.headers.get('authorization');
  if (auth && auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return '';
}

async function isAuthenticated(db: D1Database, request: Request): Promise<boolean> {
  const token = getTokenFromReq(request);
  if (!token) return false;
  const row = await db
    .prepare('SELECT expires_at FROM admin_sessions WHERE token = ?')
    .bind(token)
    .first<{ expires_at: number }>();
  if (!row) return false;
  if (row.expires_at < Date.now()) {
    await db.prepare('DELETE FROM admin_sessions WHERE token = ?').bind(token).run();
    return false;
  }
  return true;
}

export const onRequest = async (context: PagesContext): Promise<Response> => {
  const { request, env } = context;
  const url = new URL(request.url);
  const pathname = url.pathname;

  if (!env.DB) {
    return json(
      {
        ok: false,
        missingBinding: true,
        error:
          'Cloudflare D1 database binding "DB" is not configured yet in Cloudflare Pages Settings -> Bindings.',
      },
      503
    );
  }

  const db = env.DB;

  try {
    await ensureSchemaAndSeed(db);

    // 1. GET /api/store
    if (pathname === '/api/store' && request.method === 'GET') {
      const store = await readKvJson<StoreConfig>(
        db,
        'store',
        defaultStoreJson as unknown as StoreConfig
      );
      return json({ ok: true, store });
    }

    // 2. POST /api/whatsapp-orders -> Log Pending WhatsApp lead WITHOUT deducting stock yet
    if (pathname === '/api/whatsapp-orders' && request.method === 'POST') {
      const body = (await request.json()) as {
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
        return json({ ok: false, error: 'No items specified.' }, 400);
      }

      const store = await readKvJson<StoreConfig>(
        db,
        'store',
        defaultStoreJson as unknown as StoreConfig
      );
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
        return json({ ok: false, error: 'No valid products found.' }, 404);
      }

      const orders = await readKvJson<Order[]>(db, 'orders', []);
      const requestedId = (body.orderId || '').trim().toUpperCase();
      const orderId =
        requestedId && /^ANJ-\d{8}-[A-Z0-9]{4,}$/.test(requestedId)
          ? requestedId
          : generateOrderId();

      const existing = orders.find((o) => o.id.toUpperCase() === orderId);
      if (existing) {
        return json({ ok: true, order: existing });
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
      await writeKvJson(db, 'orders', orders);
      return json({ ok: true, order }, 201);
    }

    // 3. Admin Auth Endpoints
    if (pathname === '/api/admin/login' && request.method === 'POST') {
      const body = (await request.json()) as { password?: string };
      const expected = await getExpectedHash(db, env);
      const candidate = await sha256Hex(body.password || '');
      if (!body.password || candidate !== expected) {
        return json({ ok: false, error: 'Incorrect admin password.' }, 401);
      }
      const token = randomTokenHex();
      await db
        .prepare('INSERT INTO admin_sessions (token, expires_at) VALUES (?, ?)')
        .bind(token, Date.now() + SESSION_TTL_MS)
        .run();
      return json({ ok: true, token });
    }

    if (pathname === '/api/admin/session' && request.method === 'GET') {
      const authed = await isAuthenticated(db, request);
      return json({ ok: true, authenticated: authed });
    }

    if (pathname === '/api/admin/logout' && request.method === 'POST') {
      const token = getTokenFromReq(request);
      if (token) {
        await db.prepare('DELETE FROM admin_sessions WHERE token = ?').bind(token).run();
      }
      return json({ ok: true });
    }

    if (pathname === '/api/admin/change-password' && request.method === 'POST') {
      if (!(await isAuthenticated(db, request))) {
        return json({ ok: false, error: 'Unauthorized. Please log in to Admin Panel.' }, 401);
      }
      const body = (await request.json()) as {
        currentPassword?: string;
        newPassword?: string;
      };
      const expected = await getExpectedHash(db, env);
      const curHash = await sha256Hex(body.currentPassword || '');
      if (!body.currentPassword || curHash !== expected) {
        return json({ ok: false, error: 'Current password is incorrect.' }, 401);
      }
      const nextPw = String(body.newPassword || '').trim();
      if (nextPw.length < 6) {
        return json({ ok: false, error: 'New password must be at least 6 characters.' }, 400);
      }
      await writeKvJson(db, 'admin_auth', { passwordHash: await sha256Hex(nextPw) });
      return json({ ok: true, message: 'Admin password updated!' });
    }

    // 4. Protected Admin Endpoints
    if (pathname === '/api/admin/orders' && request.method === 'GET') {
      if (!(await isAuthenticated(db, request))) {
        return json({ ok: false, error: 'Unauthorized. Please log in to Admin Panel.' }, 401);
      }
      const orders = await readKvJson<Order[]>(db, 'orders', []);
      return json({ ok: true, orders });
    }

    if (pathname === '/api/admin/orders' && request.method === 'PATCH') {
      if (!(await isAuthenticated(db, request))) {
        return json({ ok: false, error: 'Unauthorized. Please log in to Admin Panel.' }, 401);
      }
      const body = (await request.json()) as {
        orderId?: string;
        status?: OrderStatus;
        trackingNumber?: string;
      };
      if (!body.orderId) return json({ ok: false, error: 'Missing orderId' }, 400);

      const orders = await readKvJson<Order[]>(db, 'orders', []);
      const idx = orders.findIndex((o) => o.id === body.orderId);
      if (idx === -1) return json({ ok: false, error: 'Order not found' }, 404);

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
        const store = await readKvJson<StoreConfig>(
          db,
          'store',
          defaultStoreJson as unknown as StoreConfig
        );
        const neededMap = new Map<string, number>();
        for (const item of prevOrder.items) {
          const key = `${item.productId}__${item.size}`;
          neededMap.set(key, (neededMap.get(key) || 0) + item.quantity);
        }

        for (const [key, qty] of neededMap.entries()) {
          const [pid, sz] = key.split('__');
          const product = store.products.find((p) => p.id === pid);
          if (!product) {
            return json({ ok: false, error: 'Ordered product no longer exists.' }, 404);
          }
          const available = getStockForSize(product, sz);
          if (available < qty) {
            return json(
              {
                ok: false,
                error: `Cannot confirm: only ${available} left for "${product.title}" (Size ${sz}).`,
              },
              409
            );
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
        await writeKvJson(db, 'store', store);
        updatedStore = store;
        nextDeducted = true;
        stockAction = 'deducted';
      } else if (wasDeducted && nextStatus === 'Cancelled') {
        const store = await readKvJson<StoreConfig>(
          db,
          'store',
          defaultStoreJson as unknown as StoreConfig
        );
        for (const item of prevOrder.items) {
          const product = store.products.find((p) => p.id === item.productId);
          if (product) {
            if (!product.sizeStock) product.sizeStock = {};
            product.sizeStock[item.size] =
              getStockForSize(product, item.size) + item.quantity;
          }
        }
        await writeKvJson(db, 'store', store);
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
      await writeKvJson(db, 'orders', orders);
      return json({ ok: true, order: updatedOrder, store: updatedStore, stockAction });
    }

    if (pathname === '/api/admin/orders' && request.method === 'DELETE') {
      if (!(await isAuthenticated(db, request))) {
        return json({ ok: false, error: 'Unauthorized. Please log in to Admin Panel.' }, 401);
      }
      const orderId = (url.searchParams.get('orderId') || '').trim();
      if (!orderId) return json({ ok: false, error: 'Missing orderId' }, 400);

      const orders = await readKvJson<Order[]>(db, 'orders', []);
      const target = orders.find((o) => o.id === orderId);
      if (!target) return json({ ok: false, error: 'Order not found' }, 404);

      const wasDeducted =
        target.stockDeducted !== undefined
          ? target.stockDeducted
          : target.status !== 'Cancelled';
      if (wasDeducted) {
        return json(
          { ok: false, error: 'Cancel the confirmed order first to restore stock before deleting.' },
          400
        );
      }

      await writeKvJson(
        db,
        'orders',
        orders.filter((o) => o.id !== orderId)
      );
      return json({ ok: true });
    }

    if (pathname === '/api/admin/inventory' && request.method === 'POST') {
      if (!(await isAuthenticated(db, request))) {
        return json({ ok: false, error: 'Unauthorized. Please log in to Admin Panel.' }, 401);
      }
      const body = (await request.json()) as {
        productId?: string;
        sizeStock?: Record<string, number>;
        codAvailable?: boolean;
      };
      if (!body.productId) return json({ ok: false, error: 'Missing productId' }, 400);

      const store = await readKvJson<StoreConfig>(
        db,
        'store',
        defaultStoreJson as unknown as StoreConfig
      );
      const product = store.products.find((p) => p.id === body.productId);
      if (!product) return json({ ok: false, error: 'Product not found' }, 404);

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
      await writeKvJson(db, 'store', store);
      return json({ ok: true, product, store });
    }

    if (pathname === '/api/save-store' && request.method === 'POST') {
      if (!(await isAuthenticated(db, request))) {
        return json({ ok: false, error: 'Unauthorized. Please log in to Admin Panel.' }, 401);
      }
      const parsed = (await request.json()) as StoreConfig;
      if (!parsed || !parsed.brand || !parsed.hero || !Array.isArray(parsed.products)) {
        return json({ ok: false, error: 'Invalid store config payload' }, 400);
      }
      await writeKvJson(db, 'store', parsed);
      return json({ ok: true });
    }

    if (pathname === '/api/upload-image' && request.method === 'POST') {
      if (!(await isAuthenticated(db, request))) {
        return json({ ok: false, error: 'Unauthorized. Please log in to Admin Panel.' }, 401);
      }
      const body = (await request.json()) as { dataUrl?: string };
      if (!body.dataUrl || !body.dataUrl.startsWith('data:image/')) {
        return json({ ok: false, error: 'Valid image required' }, 400);
      }
      // Stored as compressed JPEG dataUrl cleanly inside D1 store config
      return json({ ok: true, url: body.dataUrl });
    }

    return json({ ok: false, error: 'API endpoint not found' }, 404);
  } catch (err) {
    return json(
      { ok: false, error: err instanceof Error ? err.message : 'Cloudflare D1 server error' },
      500
    );
  }
};
