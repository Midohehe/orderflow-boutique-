-- Durable idempotency receipt plus one transaction for image-reviewed orders.
CREATE TABLE public.image_order_imports (
  request_id uuid PRIMARY KEY,
  order_id uuid NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.image_order_imports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.image_order_imports FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.create_image_order_from_review(_store_id uuid, _actor_id uuid, _draft jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  owner uuid;
  import_request_id uuid;
  existing_order uuid;
  inserted_order public.orders%ROWTYPE;
  product public.products%ROWTYPE;
  item jsonb;
  item_count integer;
  item_index integer := 0;
  quantity integer;
  unit_price numeric;
  product_total numeric := 0;
  total_quantity integer := 0;
  shipping_fee numeric;
  customer_name text;
  phone text;
  city text;
  address text;
  selected_color text;
  selected_size text;
  first_product_id uuid;
  first_product_name text;
  first_color text;
  first_size text;
  currency text;
BEGIN
  IF _store_id IS NULL OR _actor_id IS NULL OR jsonb_typeof(_draft) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'image_order_بيانات الطلب غير مكتملة';
  END IF;

  SELECT s.owner_id INTO owner
  FROM public.stores s
  WHERE s.id = _store_id
    AND (
      s.owner_id = _actor_id
      OR public.has_role(_actor_id, 'admin'::public.app_role)
      OR EXISTS (
        SELECT 1
        FROM public.store_members sm
        JOIN public.store_member_stores sms ON sms.member_id = sm.id
        WHERE sm.member_user_id = _actor_id
          AND sm.owner_id = s.owner_id
          AND sms.store_id = s.id
      )
    );
  IF owner IS NULL THEN RAISE EXCEPTION 'image_order_ليست لديك صلاحية لهذا المتجر'; END IF;

  BEGIN
    import_request_id := (_draft->>'request_id')::uuid;
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'image_order_معرّف المحاولة غير صالح';
  END;

  -- Serialize concurrent retries of the same reviewed draft before checking its receipt.
  PERFORM pg_advisory_xact_lock(hashtextextended(import_request_id::text, 0));

  SELECT i.order_id INTO existing_order
  FROM public.image_order_imports i
  WHERE i.request_id = import_request_id AND i.store_id = _store_id AND i.actor_id = _actor_id;
  IF existing_order IS NOT NULL THEN
    RETURN (SELECT to_jsonb(o) FROM public.orders o WHERE o.id = existing_order);
  END IF;
  IF EXISTS (SELECT 1 FROM public.image_order_imports i WHERE i.request_id = import_request_id) THEN
    RAISE EXCEPTION 'image_order_معرّف المحاولة مستخدم لطلب آخر';
  END IF;

  customer_name := btrim(coalesce(_draft->>'customer_name', ''));
  phone := regexp_replace(coalesce(_draft->>'phone', ''), '[^0-9]', '', 'g');
  city := btrim(coalesce(_draft->>'city', ''));
  address := btrim(coalesce(_draft->>'address', ''));
  IF customer_name = '' OR length(customer_name) > 160 THEN RAISE EXCEPTION 'image_order_أدخل اسم العميل'; END IF;
  IF length(phone) < 8 OR length(phone) > 15 THEN RAISE EXCEPTION 'image_order_راجع رقم الهاتف'; END IF;
  IF city = '' OR length(city) > 160 THEN RAISE EXCEPTION 'image_order_أدخل المدينة أو المنطقة'; END IF;
  IF length(address) > 500 THEN RAISE EXCEPTION 'image_order_العنوان طويل جدًا'; END IF;

  BEGIN
    shipping_fee := coalesce((_draft->>'shipping_fee')::numeric, 0);
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'image_order_راجع مصاريف التوصيل';
  END;
  IF shipping_fee < 0 OR shipping_fee > 1000000 OR shipping_fee = 'NaN'::numeric THEN
    RAISE EXCEPTION 'image_order_راجع مصاريف التوصيل';
  END IF;

  IF jsonb_typeof(_draft->'items') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'image_order_أضف منتجًا واحدًا على الأقل'; END IF;
  item_count := jsonb_array_length(_draft->'items');
  IF item_count < 1 OR item_count > 50 THEN RAISE EXCEPTION 'image_order_عدد المنتجات غير صالح'; END IF;

  -- Lock and validate every product before writing the parent order.
  FOR item IN SELECT value FROM jsonb_array_elements(_draft->'items') LOOP
    item_index := item_index + 1;
    BEGIN
      SELECT p.* INTO STRICT product
      FROM public.products p
      WHERE p.id = (item->>'product_id')::uuid
        AND p.store_id = _store_id
        AND p.owner_id = owner
        AND p.is_visible
        AND p.deleted_at IS NULL
      FOR SHARE;
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'image_order_اختر منتجًا صحيحًا في السطر %', item_index;
    END;
    BEGIN
      quantity := (item->>'quantity')::integer;
      unit_price := (item->>'unit_price')::numeric;
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION 'image_order_راجع الكمية والسعر في السطر %', item_index;
    END;
    IF quantity < 1 OR quantity > 999 THEN RAISE EXCEPTION 'image_order_راجع الكمية في السطر %', item_index; END IF;
    IF unit_price <= 0 OR unit_price > 1000000 OR unit_price = 'NaN'::numeric THEN RAISE EXCEPTION 'image_order_راجع السعر في السطر %', item_index; END IF;
    selected_color := nullif(btrim(coalesce(item->>'selected_color', '')), '');
    selected_size := nullif(btrim(coalesce(item->>'selected_size', '')), '');
    IF cardinality(coalesce(product.colors, ARRAY[]::text[])) > 0 AND (selected_color IS NULL OR NOT selected_color = ANY(product.colors)) THEN
      RAISE EXCEPTION 'image_order_اختر لونًا صحيحًا في السطر %', item_index;
    END IF;
    IF cardinality(coalesce(product.sizes, ARRAY[]::text[])) > 0 AND (selected_size IS NULL OR NOT selected_size = ANY(product.sizes)) THEN
      RAISE EXCEPTION 'image_order_اختر مقاسًا صحيحًا في السطر %', item_index;
    END IF;
    product_total := product_total + unit_price * quantity;
    total_quantity := total_quantity + quantity;
    IF item_index = 1 THEN
      first_product_id := product.id;
      first_product_name := product.name;
      first_color := selected_color;
      first_size := selected_size;
    END IF;
  END LOOP;
  IF product_total <= 0 OR product_total > 100000000 THEN RAISE EXCEPTION 'image_order_إجمالي المنتجات غير صالح'; END IF;

  SELECT ss.currency_code INTO currency
  FROM public.store_settings ss
  WHERE ss.store_id = _store_id
  ORDER BY ss.updated_at DESC, ss.id DESC
  LIMIT 1;

  INSERT INTO public.orders (
    owner_id, store_id, customer_name, phone, address, city,
    product_id, product_name, price, quantity, status,
    selected_color, selected_size, shipping_fee, shipping_included,
    matched_zone_id, matched_area_id, matched_zone_name, matched_area_name,
    currency_code, needs_manual_review
  ) VALUES (
    owner, _store_id, customer_name, phone, address, city,
    first_product_id, CASE WHEN item_count > 1 THEN first_product_name || ' +' || (item_count - 1)::text ELSE first_product_name END,
    product_total, total_quantity, 'pending', first_color, first_size, shipping_fee, false,
    nullif(_draft->>'matched_zone_id', '')::integer, nullif(_draft->>'matched_area_id', '')::integer,
    nullif(btrim(coalesce(_draft->>'matched_zone_name', '')), ''), nullif(btrim(coalesce(_draft->>'matched_area_name', '')), ''),
    currency, false
  ) RETURNING * INTO inserted_order;

  item_index := 0;
  FOR item IN SELECT value FROM jsonb_array_elements(_draft->'items') LOOP
    item_index := item_index + 1;
    SELECT p.* INTO STRICT product FROM public.products p WHERE p.id = (item->>'product_id')::uuid;
    quantity := (item->>'quantity')::integer;
    unit_price := (item->>'unit_price')::numeric;
    selected_color := nullif(btrim(coalesce(item->>'selected_color', '')), '');
    selected_size := nullif(btrim(coalesce(item->>'selected_size', '')), '');
    INSERT INTO public.order_items (order_id, owner_id, store_id, product_id, product_name, selected_color, selected_size, quantity, price)
    VALUES (inserted_order.id, owner, _store_id, product.id, product.name, selected_color, selected_size, quantity, unit_price);
  END LOOP;

  INSERT INTO public.image_order_imports(request_id, order_id, store_id, actor_id)
  VALUES(import_request_id, inserted_order.id, _store_id, _actor_id);
  RETURN to_jsonb(inserted_order);
END;
$$;

REVOKE ALL ON FUNCTION public.create_image_order_from_review(uuid, uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_image_order_from_review(uuid, uuid, jsonb) TO service_role;
COMMENT ON FUNCTION public.create_image_order_from_review(uuid, uuid, jsonb) IS
  'Service-only atomic commit for a user-reviewed image order; validates actor/store/product/variants and is idempotent by request_id.';
