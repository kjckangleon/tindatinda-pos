-- Additive storefront pilot. No existing checkout, product or inventory rows are changed.
create table if not exists public.storefront_settings (
 store_id uuid primary key references public.stores(id) on delete cascade,
 slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 64),
 enabled boolean not null default false,
 title text not null check(length(title) between 1 and 120),
 description text not null default '' check(length(description)<=500),
 accent_color text not null default '#2563eb' check(accent_color ~ '^#[0-9A-Fa-f]{6}$'),
 updated_at timestamptz not null default now()
);
create table if not exists public.storefront_products (
 store_id uuid not null references public.stores(id) on delete cascade,
 product_id uuid not null references public.products(id) on delete cascade,
 published boolean not null default false,
 primary key(store_id,product_id)
);
create index if not exists storefront_products_published_idx on public.storefront_products(store_id,published);
alter table public.storefront_settings enable row level security;
alter table public.storefront_products enable row level security;
drop policy if exists storefront_settings_read on public.storefront_settings;
create policy storefront_settings_read on public.storefront_settings for select to authenticated using(
 public.is_platform_admin() or exists(select 1 from public.store_members m where m.store_id=storefront_settings.store_id and m.user_id=auth.uid())
);
drop policy if exists storefront_settings_write on public.storefront_settings;
create policy storefront_settings_write on public.storefront_settings for all to authenticated using(
 public.is_platform_admin() or exists(select 1 from public.store_members m where m.store_id=storefront_settings.store_id and m.user_id=auth.uid() and m.role in ('owner','manager'))
) with check(
 public.is_platform_admin() or exists(select 1 from public.store_members m where m.store_id=storefront_settings.store_id and m.user_id=auth.uid() and m.role in ('owner','manager'))
);
drop policy if exists storefront_products_manage on public.storefront_products;
create policy storefront_products_manage on public.storefront_products for all to authenticated using(
 public.is_platform_admin() or exists(select 1 from public.store_members m where m.store_id=storefront_products.store_id and m.user_id=auth.uid() and m.role in ('owner','manager'))
) with check(
 (public.is_platform_admin() or exists(select 1 from public.store_members m where m.store_id=storefront_products.store_id and m.user_id=auth.uid() and m.role in ('owner','manager')))
 and exists(select 1 from public.products p where p.id=product_id and p.store_id=storefront_products.store_id)
);
-- Public RPC is the only anonymous data path: no barcodes, costs, customer records or raw stock.
create or replace function public.public_storefront(p_slug text)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
  'store',jsonb_build_object('title',ss.title,'description',ss.description,'accent_color',ss.accent_color,'slug',ss.slug),
  'products',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'price_cents',p.price_cents,'available',p.stock>0,'image_path',p.image_path) order by p.name)
   from public.storefront_products sp join public.products p on p.id=sp.product_id and p.store_id=sp.store_id
   where sp.store_id=ss.store_id and sp.published=true), '[]'::jsonb)
 )
 from public.storefront_settings ss
 join public.stores s on s.id=ss.store_id and s.active=true
 join public.store_feature_settings fs on fs.store_id=ss.store_id and fs.feature_key='online_storefront' and fs.enabled=true
 where ss.slug=p_slug and ss.enabled=true
$$;
revoke all on function public.public_storefront(text) from public;
grant execute on function public.public_storefront(text) to anon,authenticated;
-- Explicit opt-in: missing storefront feature row must evaluate to false.
alter table public.store_feature_settings drop constraint if exists store_feature_settings_feature_key_check;
alter table public.store_feature_settings add constraint store_feature_settings_feature_key_check
 check(feature_key in ('expense_tracking','receivables','advanced_analytics','barcode_scanner','production_tracking','ice_delivery_tracking','ice_stock_history','ice_sales_trends','ice_production_comparison','online_storefront'));
create or replace function public.store_feature_enabled(p_store_id uuid,p_feature_key text)
returns boolean language sql stable security invoker set search_path='' as $$
 select case when p_feature_key not in ('expense_tracking','receivables','advanced_analytics','barcode_scanner','production_tracking','ice_delivery_tracking','ice_stock_history','ice_sales_trends','ice_production_comparison','online_storefront') then false
 else coalesce((select s.enabled from public.store_feature_settings s where s.store_id=p_store_id and s.feature_key=p_feature_key),p_feature_key<>'online_storefront') end
 where public.is_platform_admin() or exists(select 1 from public.store_members m where m.store_id=p_store_id and m.user_id=auth.uid())
$$;
revoke all on function public.store_feature_enabled(uuid,text) from public,anon;
grant execute on function public.store_feature_enabled(uuid,text) to authenticated;
