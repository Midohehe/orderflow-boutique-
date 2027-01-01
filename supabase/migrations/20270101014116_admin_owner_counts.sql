-- Product and order totals per owner for the super admin stores page.
-- The page used to fetch the rows and count them, which stops at the API row limit.
CREATE OR REPLACE FUNCTION public.admin_owner_counts()
RETURNS TABLE(owner_id uuid, product_count integer, order_count integer, deleted_order_count integer)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Access denied' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT p.user_id,
    (SELECT count(*)::integer FROM public.products x
      WHERE x.owner_id = p.user_id AND x.deleted_at IS NULL),
    coalesce(o.active, 0),
    coalesce(o.deleted, 0)
  FROM public.profiles p
  LEFT JOIN (
    SELECT r.owner_id AS oid,
      (count(*) FILTER (WHERE NOT r.is_deleted))::integer AS active,
      (count(*) FILTER (WHERE r.is_deleted))::integer AS deleted
    FROM public.orders r
    GROUP BY r.owner_id
  ) o ON o.oid = p.user_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_owner_counts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_owner_counts() TO authenticated;
