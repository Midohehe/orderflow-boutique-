-- Close three access gaps found in the 2027-01-01 review.
SET LOCAL lock_timeout = '5s';

-- 1) products.purchase_price was readable by anyone. A column REVOKE has no effect
--    while a table-level SELECT grant exists, so replace it with column grants.
--    Owners read costs through get_owner_product_costs().
--    NOTE: a column added to products later needs its own GRANT SELECT here.
REVOKE SELECT ON public.products FROM PUBLIC, anon, authenticated;
GRANT SELECT (
  id, name, description, price, original_price, images, slug, created_at, updated_at,
  colors, sizes, product_codes, is_visible, owner_id, stock, variant_stock,
  variant_warehouse_codes, easyorders_product_id, variant_easyorders_ids,
  warehouse_linked, upsell_enabled, upsell_offers, deleted_at, variant_skus, store_id,
  upsell_title, order_form_on_top, category_id, size_chart_url, reviews, color_images
) ON public.products TO anon, authenticated;

-- 2) The orders insert policy compared s.owner_id with itself, so any signed-in user
--    could insert into any store. Public checkout uses the service role (create-order).
DROP POLICY IF EXISTS "Public insert orders" ON public.orders;
DROP POLICY IF EXISTS store_tenant_insert ON public.orders;
CREATE POLICY store_tenant_insert ON public.orders
  FOR INSERT TO authenticated
  WITH CHECK (public.rls_store_write(store_id, owner_id));

--    Same gap on items: anyone could add items to any order younger than 15 minutes.
DROP POLICY IF EXISTS "Public insert order_items" ON public.order_items;
DROP POLICY IF EXISTS authenticated_insert_order_items ON public.order_items;
CREATE POLICY authenticated_insert_order_items ON public.order_items
  FOR INSERT TO authenticated
  WITH CHECK (
    public.rls_store_write(store_id, owner_id)
    AND EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND o.store_id = order_items.store_id
        AND o.owner_id = order_items.owner_id
    )
  );

-- 3) Users could reactivate themselves or extend their subscription by updating their
--    own profile. Only self-service columns stay writable; admins use admin-manage-users.
REVOKE UPDATE ON public.profiles FROM PUBLIC, anon, authenticated;
GRANT UPDATE (
  username, full_name, webhook_token, easyorders_api_key,
  easyorders_enabled, strict_stock_enabled
) ON public.profiles TO authenticated;
