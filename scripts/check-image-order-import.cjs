const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { PGlite } = require('../../test-deps/node_modules/@electric-sql/pglite');

async function main() {
  const db = new PGlite();
  await db.exec(`
    create schema auth;
    create role anon; create role authenticated; create role service_role;
    create type public.app_role as enum ('admin','user');
    create table auth.users(id uuid primary key);
    create table public.stores(id uuid primary key, owner_id uuid not null references auth.users(id));
    create table public.store_members(id uuid primary key, member_user_id uuid, owner_id uuid);
    create table public.store_member_stores(member_id uuid, store_id uuid, primary key(member_id,store_id));
    create table public.products(
      id uuid primary key, owner_id uuid not null, store_id uuid, name text not null, price numeric not null,
      colors text[] default '{}', sizes text[] default '{}', is_visible boolean default true,
      deleted_at timestamptz, purchase_price numeric default 0
    );
    create table public.orders(
      id uuid primary key default gen_random_uuid(), owner_id uuid not null, store_id uuid,
      customer_name text not null, phone text not null, address text not null, city text not null,
      product_id uuid, product_name text not null, price numeric not null, quantity integer default 1,
      status text default 'pending', selected_color text, selected_size text, shipping_fee numeric default 0,
      shipping_included boolean default false, matched_zone_id integer, matched_area_id integer,
      matched_zone_name text, matched_area_name text, currency_code text, needs_manual_review boolean default false,
      order_code text, created_at timestamptz default now()
    );
    create table public.order_items(
      id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
      owner_id uuid not null, store_id uuid, product_id uuid, product_name text not null,
      selected_color text, selected_size text, quantity integer not null, price numeric not null,
      purchase_price_snapshot numeric
    );
    create table public.store_settings(
      id uuid primary key default gen_random_uuid(), store_id uuid, currency_code text,
      updated_at timestamptz default now()
    );
    create function public.has_role(uuid, public.app_role) returns boolean language sql stable as $$ select false $$;
  `);
  const migration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261126144035_create_image_order_atomic.sql'), 'utf8');
  await db.exec(migration);

  const owner = '11111111-1111-4111-8111-111111111111';
  const outsider = '22222222-2222-4222-8222-222222222222';
  const store = '33333333-3333-4333-8333-333333333333';
  const product = '44444444-4444-4444-8444-444444444444';
  await db.query(`insert into auth.users values ($1),($2)`, [owner, outsider]);
  await db.query(`insert into public.stores values ($1,$2)`, [store, owner]);
  await db.query(`insert into public.products(id,owner_id,store_id,name,price,colors,sizes) values ($1,$2,$3,'قميص',25,array['أحمر','أزرق'],array['M','L'])`, [product, owner, store]);
  await db.query(`insert into public.store_settings(store_id,currency_code) values ($1,'LYD')`, [store]);

  const request = '55555555-5555-4555-8555-555555555555';
  const draft = { request_id: request, customer_name: 'محمد علي', phone: '0912345678', city: 'طرابلس', address: 'حي الأندلس', shipping_fee: 10, items: [
    { product_id: product, selected_color: 'أحمر', selected_size: 'M', quantity: 2, unit_price: 30 },
    { product_id: product, selected_color: 'أزرق', selected_size: 'L', quantity: 1, unit_price: 25 },
  ] };
  const first = await db.query(`select public.create_image_order_from_review($1,$2,$3::jsonb) as result`, [store, owner, JSON.stringify(draft)]);
  const orderId = first.rows[0].result.id;
  const order = await db.query(`select price,quantity,shipping_fee,currency_code,product_name from public.orders where id=$1`, [orderId]);
  assert.deepStrictEqual({ price: Number(order.rows[0].price), quantity: order.rows[0].quantity, shipping: Number(order.rows[0].shipping_fee), currency: order.rows[0].currency_code }, { price: 85, quantity: 3, shipping: 10, currency: 'LYD' });
  assert.match(order.rows[0].product_name, /\+1$/);
  assert.strictEqual(Number((await db.query(`select count(*) as n from public.order_items where order_id=$1`, [orderId])).rows[0].n), 2);

  const repeated = await db.query(`select public.create_image_order_from_review($1,$2,$3::jsonb) as result`, [store, owner, JSON.stringify(draft)]);
  assert.strictEqual(repeated.rows[0].result.id, orderId, 'same request id must return the existing order');
  assert.strictEqual(Number((await db.query(`select count(*) as n from public.orders`)).rows[0].n), 1, 'retry must not duplicate the order');

  const invalidVariant = { ...draft, request_id: '66666666-6666-4666-8666-666666666666', items: [{ ...draft.items[0], selected_color: null }] };
  await assert.rejects(() => db.query(`select public.create_image_order_from_review($1,$2,$3::jsonb)`, [store, owner, JSON.stringify(invalidVariant)]), /اختر لون/);
  const invalidProduct = { ...draft, request_id: '77777777-7777-4777-8777-777777777777', items: [{ ...draft.items[0], product_id: outsider }] };
  await assert.rejects(() => db.query(`select public.create_image_order_from_review($1,$2,$3::jsonb)`, [store, owner, JSON.stringify(invalidProduct)]), /اختر منتج/);
  await assert.rejects(() => db.query(`select public.create_image_order_from_review($1,$2,$3::jsonb)`, [store, outsider, JSON.stringify({ ...draft, request_id: '88888888-8888-4888-8888-888888888888' })]), /صلاحية/);
  assert.strictEqual(Number((await db.query(`select count(*) as n from public.orders`)).rows[0].n), 1, 'failed commits must leave no partial order');
  assert.strictEqual(Number((await db.query(`select count(*) as n from public.image_order_imports`)).rows[0].n), 1, 'failed commits must leave no receipt');

  const security = await db.query(`select c.relrowsecurity as rls, has_table_privilege('authenticated','public.image_order_imports','select') as auth_select from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='image_order_imports'`);
  assert.strictEqual(security.rows[0].rls, true);
  assert.strictEqual(security.rows[0].auth_select, false);

  const edgeSource = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', 'extract-order-from-image', 'index.ts'), 'utf8');
  const ordersSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'pages', 'Orders.tsx'), 'utf8');
  const reviewSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'components', 'ImageOrderReviewDialog.tsx'), 'utf8');
  assert.match(edgeSource, /type:\s*"image_url"/, 'image must be sent to the vision model');
  assert.match(edgeSource, /detail:\s*"original"/, 'dense Messenger screenshots must retain OCR detail');
  assert.match(edgeSource, /products_total/, 'product totals must be separated from unit prices');
  assert.match(edgeSource, /إجمالي المنتجات والكمية/, 'unit prices must be reconciled from the stated total and quantity');
  assert.match(edgeSource, /تم تحويل للحجوزات/, 'Messenger UI text must be explicitly excluded');
  assert.match(edgeSource, /الاسم المستخرج يبدو جزءًا من عنوان التوصيل/, 'address text must not be accepted as a customer name');
  assert.match(edgeSource, /cleanCustomerName/, 'placeholder and incomplete customer names must be rejected');
  assert.match(edgeSource, /reasoning_effort:\s*"none"/, 'GPT-6 Luna tool calls must disable reasoning in Chat Completions');
  assert.match(edgeSource, /admin\.auth\.getUser\(token\)/, 'the function must verify the user server-side');
  assert.match(edgeSource, /has_store_access/, 'the function must enforce exact store access');
  assert.doesNotMatch(edgeSource, /from\("orders"\)\.insert/, 'the edge function must not create partial orders directly');
  assert.match(edgeSource, /create_image_order_from_review/, 'confirmed drafts must use the atomic database function');
  assert.match(ordersSource, /setImageReviewOpen\(true\)/, 'extraction must open review instead of saving');
  assert.match(reviewSource, /imageOrderValidation/, 'review UI must block incomplete drafts');
  console.log('image order import checks passed');
}

main().catch((error) => { console.error(error); process.exit(1); });
