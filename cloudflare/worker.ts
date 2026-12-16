/**
 * Al Noor Jubba — Cloudflare Workers + D1 Production API Blueprint
 * Matches the exact REST endpoints implemented in server/storeBackend.ts.
 *
 * Bindings expected in wrangler.toml:
 *   [[d1_databases]]
 *   binding = "DB"
 *   database_name = "al-noor-jubba-db"
 *   database_id = "<your-d1-id>"
 *
 *   [vars]
 *   ADMIN_TOKEN = "<set-secret-via-wrangler-secret-put>"
 */

interface Env {
  DB: D1Database;
  ADMIN_TOKEN?: string;
}

interface OrderItemInput {
  productId: string;
  size: string;
  color?: string;
  quantity: number;
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  });
}

function addDaysFormatted(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function generateOrderId(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 4).toUpperCase();
  return `ANJ-${y}${m}${day}-${rand}`;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const pathname = url.pathname;

    try {
      // 1) GET /api/store — Full catalog + stock + brand config
      if (pathname === '/api/store' && request.method === 'GET') {
        const cfg = await env.DB.prepare('SELECT * FROM store_config WHERE id = 1').first<Record<string, string>>();
        const prodRows = await env.DB.prepare('SELECT data_json, size_stock_json, cod_available FROM products').all<Record<string, unknown>>();

        const products = (prodRows.results || []).map((row) => {
          const parsed = JSON.parse(String(row.data_json));
          return {
            ...parsed,
            sizeStock: JSON.parse(String(row.size_stock_json)),
            codAvailable: Number(row.cod_available) !== 0,
          };
        });

        return json({
          brand: cfg ? JSON.parse(cfg.brand_json) : {},
          hero: cfg ? JSON.parse(cfg.hero_json) : {},
          fabrics: cfg ? JSON.parse(cfg.fabrics_json) : [],
          reels: cfg ? JSON.parse(cfg.reels_json) : [],
          showcaseIds: cfg ? JSON.parse(cfg.showcase_ids_json) : [],
          products,
        });
      }

      // 2) POST /api/check-availability — Per-size cart validation
      if (pathname === '/api/check-availability' && request.method === 'POST') {
        const body = (await request.json()) as { items?: OrderItemInput[] };
        const items = Array.isArray(body.items) ? body.items : [];
        let allAvailable = true;
        const results = [];

        for (const reqItem of items) {
          const row = await env.DB.prepare(
            'SELECT title, size_stock_json FROM products WHERE id = ?'
          )
            .bind(reqItem.productId)
            .first<{ title: string; size_stock_json: string }>();

          if (!row) {
            allAvailable = false;
            results.push({ ...reqItem, availableStock: 0, ok: false, reason: 'Product not found' });
            continue;
          }
          const stockMap = JSON.parse(row.size_stock_json) as Record<string, number>;
          const availableStock = Math.max(0, Number(stockMap[reqItem.size] ?? 0));
          const ok = availableStock >= Math.max(1, Number(reqItem.quantity) || 1);
          if (!ok) allAvailable = false;

          results.push({
            ...reqItem,
            title: row.title,
            availableStock,
            ok,
            reason:
              availableStock === 0
                ? `Size ${reqItem.size} is Currently Unavailable`
                : !ok
                  ? `Only ${availableStock} left in Size ${reqItem.size}`
                  : 'In Stock',
          });
        }

        return json({ ok: allAvailable, results });
      }

      // 3) POST /api/orders — Validate address/PIN + deduct stock + persist order
      if (pathname === '/api/orders' && request.method === 'POST') {
        const body = (await request.json()) as {
          items?: OrderItemInput[];
          address?: {
            fullName: string;
            phone: string;
            pincode: string;
            line1: string;
            line2?: string;
            city: string;
            state: string;
          };
          paymentMethod?: 'Prepaid' | 'COD';
        };

        const items = Array.isArray(body.items) ? body.items : [];
        const addr = body.address;
        const phoneDigits = String(addr?.phone || '').replace(/\D/g, '').slice(-10);
        const pinDigits = String(addr?.pincode || '').replace(/\D/g, '');

        if (!addr?.fullName?.trim() || phoneDigits.length !== 10 || pinDigits.length !== 6 || !addr.line1?.trim() || !addr.city?.trim() || !addr.state?.trim()) {
          return json({ error: 'Valid Full Name, 10-digit Phone, 6-digit PIN Code, Address, City, and State are required.' }, 400);
        }
        if (items.length === 0) {
          return json({ error: 'Your Royal Bag is empty.' }, 400);
        }

        const paymentMethod = body.paymentMethod === 'COD' ? 'COD' : 'Prepaid';
        let subtotal = 0;
        const resolvedItems = [];
        const stockStatements: D1PreparedStatement[] = [];

        for (const reqItem of items) {
          const qty = Math.max(1, Math.floor(Number(reqItem.quantity) || 1));
          const row = await env.DB.prepare(
            'SELECT title, price, image, size_stock_json, cod_available FROM products WHERE id = ?'
          )
            .bind(reqItem.productId)
            .first<{ title: string; price: number | null; image: string; size_stock_json: string; cod_available: number }>();

          if (!row) return json({ error: `Product not found: ${reqItem.productId}` }, 404);
          if (paymentMethod === 'COD' && row.cod_available === 0) {
            return json({ error: `Cash on Delivery is unavailable for "${row.title}". Please choose Prepaid.` }, 400);
          }

          const stockMap = JSON.parse(row.size_stock_json) as Record<string, number>;
          const currentStock = Math.max(0, Number(stockMap[reqItem.size] ?? 0));
          if (currentStock < qty) {
            return json({ error: `Insufficient stock for "${row.title}" Size ${reqItem.size} (only ${currentStock} left).` }, 409);
          }

          stockMap[reqItem.size] = currentStock - qty;
          stockStatements.push(
            env.DB.prepare('UPDATE products SET size_stock_json = ?, updated_at = ? WHERE id = ?').bind(
              JSON.stringify(stockMap),
              new Date().toISOString(),
              reqItem.productId
            )
          );

          const unitPrice = row.price ?? 0;
          subtotal += unitPrice * qty;
          resolvedItems.push({
            productId: reqItem.productId,
            title: row.title,
            image: row.image,
            size: reqItem.size,
            color: reqItem.color,
            quantity: qty,
            unitPrice,
            lineTotal: unitPrice * qty,
          });
        }

        const shippingFee = subtotal >= 1500 ? 0 : 99;
        const codFee = paymentMethod === 'COD' ? 50 : 0;
        const totalAmount = subtotal + shippingFee + codFee;
        const now = new Date().toISOString();
        const orderId = generateOrderId();
        const estimatedDelivery = `${addDaysFormatted(3)} – ${addDaysFormatted(5)}`;
        const timeline = [
          {
            status: 'Pending',
            timestamp: now,
            note: `Order placed via ${paymentMethod}. Delivery to ${addr.city} (${pinDigits}).`,
          },
        ];

        const order = {
          id: orderId,
          createdAt: now,
          updatedAt: now,
          status: 'Pending',
          paymentMethod,
          paymentStatus: paymentMethod === 'Prepaid' ? 'Paid (Online)' : 'Pay on Delivery',
          items: resolvedItems,
          subtotal,
          shippingFee,
          codFee,
          totalAmount,
          address: { ...addr, phone: phoneDigits, pincode: pinDigits },
          estimatedDelivery,
          timeline,
        };

        const insertOrder = env.DB.prepare(
          `INSERT INTO orders (id, created_at, updated_at, status, payment_method, payment_status, items_json, subtotal, shipping_fee, cod_fee, total_amount, customer_name, customer_phone, address_json, estimated_delivery, timeline_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          orderId,
          now,
          now,
          order.status,
          paymentMethod,
          order.paymentStatus,
          JSON.stringify(resolvedItems),
          subtotal,
          shippingFee,
          codFee,
          totalAmount,
          addr.fullName.trim(),
          phoneDigits,
          JSON.stringify(order.address),
          estimatedDelivery,
          JSON.stringify(timeline)
        );

        await env.DB.batch([...stockStatements, insertOrder]);
        return json({ ok: true, order });
      }

      // 4) GET /api/orders/track?orderId=...&phone=...
      if (pathname === '/api/orders/track' && request.method === 'GET') {
        const orderId = (url.searchParams.get('orderId') || '').trim().toUpperCase();
        const phone = (url.searchParams.get('phone') || '').replace(/\D/g, '').slice(-10);

        const row = orderId
          ? await env.DB.prepare('SELECT * FROM orders WHERE UPPER(id) = ?').bind(orderId).first<Record<string, unknown>>()
          : phone
            ? await env.DB.prepare('SELECT * FROM orders WHERE customer_phone = ? ORDER BY created_at DESC LIMIT 1').bind(phone).first<Record<string, unknown>>()
            : null;

        if (!row) return json({ error: 'Order not found. Check your Order ID or Phone number.' }, 404);
        if (phone && String(row.customer_phone) !== phone) {
          return json({ error: 'Phone number does not match this Order ID.' }, 403);
        }

        return json({
          ok: true,
          order: {
            id: row.id,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            status: row.status,
            paymentMethod: row.payment_method,
            paymentStatus: row.payment_status,
            items: JSON.parse(String(row.items_json)),
            subtotal: row.subtotal,
            shippingFee: row.shipping_fee,
            codFee: row.cod_fee,
            totalAmount: row.total_amount,
            address: JSON.parse(String(row.address_json)),
            estimatedDelivery: row.estimated_delivery,
            trackingNumber: row.tracking_number,
            timeline: JSON.parse(String(row.timeline_json)),
          },
        });
      }

      return json({ error: 'Not Found' }, 404);
    } catch (err) {
      return json({ error: err instanceof Error ? err.message : 'Internal server error' }, 500);
    }
  },
};
