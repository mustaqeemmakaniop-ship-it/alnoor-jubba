-- Al Noor Jubba — Supabase (PostgreSQL) Production Schema + Atomic Order RPC
-- Run inside Supabase SQL Editor when deploying with Supabase Free Tier.

CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  shortcode TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  fabric TEXT NOT NULL,
  sizes TEXT[] NOT NULL DEFAULT '{}',
  size_stock JSONB NOT NULL DEFAULT '{}'::jsonb,
  cod_available BOOLEAN NOT NULL DEFAULT TRUE,
  price INTEGER,
  price_label TEXT NOT NULL DEFAULT 'Inquiry on WhatsApp',
  badge TEXT,
  highlight_note TEXT,
  shipping_note TEXT NOT NULL DEFAULT 'All India Shipping Available',
  image TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Prepaid', 'COD')),
  payment_status TEXT NOT NULL,
  items JSONB NOT NULL,
  subtotal INTEGER NOT NULL,
  shipping_fee INTEGER NOT NULL,
  cod_fee INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  address JSONB NOT NULL,
  estimated_delivery TEXT NOT NULL,
  tracking_number TEXT,
  timeline JSONB NOT NULL DEFAULT '[]'::jsonb
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Public storefront can read products & per-size stock
CREATE POLICY "Public read products" ON public.products
  FOR SELECT USING (TRUE);

-- Customers can look up orders only via controlled RPC or verified phone/order filter
CREATE OR REPLACE FUNCTION public.place_order_atomic(
  p_order_id TEXT,
  p_items JSONB,
  p_address JSONB,
  p_payment_method TEXT,
  p_estimated_delivery TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_item JSONB;
  v_prod RECORD;
  v_size TEXT;
  v_qty INTEGER;
  v_current_stock INTEGER;
  v_subtotal INTEGER := 0;
  v_shipping INTEGER := 0;
  v_cod_fee INTEGER := 0;
  v_total INTEGER := 0;
  v_resolved JSONB := '[]'::jsonb;
  v_phone TEXT;
  v_timeline JSONB;
BEGIN
  v_phone := RIGHT(REGEXP_REPLACE(COALESCE(p_address->>'phone', ''), '\D', '', 'g'), 10);
  IF LENGTH(v_phone) <> 10 THEN
    RAISE EXCEPTION 'Valid 10-digit mobile number required';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_size := v_item->>'size';
    v_qty := GREATEST(1, COALESCE((v_item->>'quantity')::INTEGER, 1));

    SELECT * INTO v_prod
    FROM public.products
    WHERE id = v_item->>'productId'
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product not found: %', v_item->>'productId';
    END IF;

    IF p_payment_method = 'COD' AND NOT v_prod.cod_available THEN
      RAISE EXCEPTION 'Cash on Delivery not available for %', v_prod.title;
    END IF;

    v_current_stock := COALESCE((v_prod.size_stock->>v_size)::INTEGER, 0);
    IF v_current_stock < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (Size %): only % left', v_prod.title, v_size, v_current_stock;
    END IF;

    UPDATE public.products
    SET size_stock = jsonb_set(size_stock, ARRAY[v_size], to_jsonb(v_current_stock - v_qty)),
        updated_at = NOW()
    WHERE id = v_prod.id;

    v_subtotal := v_subtotal + (COALESCE(v_prod.price, 0) * v_qty);
    v_resolved := v_resolved || jsonb_build_array(jsonb_build_object(
      'productId', v_prod.id,
      'title', v_prod.title,
      'image', v_prod.image,
      'size', v_size,
      'quantity', v_qty,
      'unitPrice', COALESCE(v_prod.price, 0),
      'lineTotal', COALESCE(v_prod.price, 0) * v_qty
    ));
  END LOOP;

  v_shipping := CASE WHEN v_subtotal >= 1500 THEN 0 ELSE 99 END;
  v_cod_fee := CASE WHEN p_payment_method = 'COD' THEN 50 ELSE 0 END;
  v_total := v_subtotal + v_shipping + v_cod_fee;
  v_timeline := jsonb_build_array(jsonb_build_object(
    'status', 'Pending',
    'timestamp', NOW(),
    'note', format('Order placed via %s.', p_payment_method)
  ));

  INSERT INTO public.orders (
    id, status, payment_method, payment_status, items, subtotal, shipping_fee, cod_fee,
    total_amount, customer_name, customer_phone, address, estimated_delivery, timeline
  ) VALUES (
    p_order_id,
    'Pending',
    p_payment_method,
    CASE WHEN p_payment_method = 'Prepaid' THEN 'Paid (Online)' ELSE 'Pay on Delivery' END,
    v_resolved,
    v_subtotal,
    v_shipping,
    v_cod_fee,
    v_total,
    COALESCE(p_address->>'fullName', 'Customer'),
    v_phone,
    p_address,
    p_estimated_delivery,
    v_timeline
  );

  RETURN jsonb_build_object('ok', TRUE, 'orderId', p_order_id, 'totalAmount', v_total);
END;
$$;
