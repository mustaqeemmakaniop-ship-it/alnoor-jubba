-- Al Noor Jubba — Cloudflare D1 (SQLite) Production Schema
-- Run locally: npx wrangler d1 execute al-noor-jubba-db --local --file=./cloudflare/schema.sql
-- Run remote:  npx wrangler d1 execute al-noor-jubba-db --remote --file=./cloudflare/schema.sql

CREATE TABLE IF NOT EXISTS store_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  brand_json TEXT NOT NULL,
  hero_json TEXT NOT NULL,
  fabrics_json TEXT NOT NULL,
  reels_json TEXT NOT NULL,
  showcase_ids_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  shortcode TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  fabric TEXT NOT NULL,
  sizes_json TEXT NOT NULL,
  size_stock_json TEXT NOT NULL,
  cod_available INTEGER NOT NULL DEFAULT 1,
  price INTEGER,
  price_label TEXT NOT NULL,
  badge TEXT,
  highlight_note TEXT,
  shipping_note TEXT NOT NULL,
  image TEXT NOT NULL,
  caption TEXT NOT NULL,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL,
  items_json TEXT NOT NULL,
  subtotal INTEGER NOT NULL,
  shipping_fee INTEGER NOT NULL,
  cod_fee INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  address_json TEXT NOT NULL,
  estimated_delivery TEXT NOT NULL,
  tracking_number TEXT,
  timeline_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, created_at DESC);
