-- Reversible, auditable standard POS voids. Existing sales remain untouched.
alter table public.sales add column if not exists voided_at timestamptz;
alter table public.sales add column if not exists voided_by uuid references auth.users(id);
alter table public.sales add column if not exists void_reason text;
create index if not exists sales_store_voided_idx on public.sales(store_id,voided_at,created_at desc);
create table if not exists public.sale_void_audit(
 id uuid primary key default gen_random_uuid(),
 store_id uuid not null references public.stores(id),
 sale_id uuid not null unique references public.sales(id),
 actor_id uuid not null references auth.users(id),
 reason text not null check(length(trim(reason)) between 3 and 500),
 total_cents bigint not null,
 created_at timestamptz not null default now()
);
alter table public.sale_void_audit enable row level security;
drop policy if exists sale_void_audit_read on public.sale_void_audit;
create policy sale_void_audit_read on public.sale_void_audit for select to authenticated using(
 public.is_platform_admin() or exists(select 1 from public.store_members m where m.store_id=sale_void_audit.store_id and m.user_id=auth.uid() and m.role in ('owner','manager'))
);
revoke insert,update,delete on public.sale_void_audit from anon,authenticated;
create or replace function public.void_pos_sale(p_store_id uuid,p_sale_id uuid,p_reason text)
returns void language plpgsql security definer set search_path='' as $$
declare v_sale public.sales%rowtype;v_line record;
begin
 if auth.uid() is null or not (public.is_platform_admin() or public.has_store_role(p_store_id,array['owner','manager'])) then raise exception 'Not authorized to void sales';end if;
 if p_reason is null or length(trim(p_reason)) not between 3 and 500 then raise exception 'Provide a reason (3-500 characters)';end if;
 -- Explicit pilot allowlist. Other tenants cannot use the RPC even if they call it directly.
 if not exists(select 1 from public.stores where id=p_store_id and lower(name)='yelogo' and active=true) then raise exception 'Sale voiding is not enabled for this store';end if;
 select * into v_sale from public.sales where id=p_sale_id and store_id=p_store_id for update;
 if not found then raise exception 'Sale not found';end if;
 if v_sale.voided_at is not null then raise exception 'Sale already voided';end if;
 -- Lock all products in stable order; a void never decrements stock.
 for v_line in select product_id,sum(qty)::bigint qty from public.sale_lines where sale_id=p_sale_id group by product_id order by product_id loop
  if v_line.qty>2147483647 then raise exception 'Invalid stock restoration quantity';end if;
  perform 1 from public.products where id=v_line.product_id and store_id=p_store_id for update;
  if not found then raise exception 'Product missing; cannot restore stock';end if;
 end loop;
 for v_line in select product_id,sum(qty)::bigint qty from public.sale_lines where sale_id=p_sale_id group by product_id order by product_id loop
  update public.products set stock=stock+v_line.qty::integer where id=v_line.product_id and store_id=p_store_id;
  insert into public.inventory_movements(store_id,product_id,delta,reason,actor_id)
   values(p_store_id,v_line.product_id,v_line.qty::integer,'sale_void',auth.uid());
 end loop;
 update public.sales set voided_at=now(),voided_by=auth.uid(),void_reason=trim(p_reason) where id=p_sale_id;
 insert into public.sale_void_audit(store_id,sale_id,actor_id,reason,total_cents)
 values(p_store_id,p_sale_id,auth.uid(),trim(p_reason),v_sale.total_cents);
end $$;
revoke all on function public.void_pos_sale(uuid,uuid,text) from public,anon;
grant execute on function public.void_pos_sale(uuid,uuid,text) to authenticated;
