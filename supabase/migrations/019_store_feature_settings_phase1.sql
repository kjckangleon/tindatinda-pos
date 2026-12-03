-- Phase 1 only: additive feature configuration. No application enforcement or transaction changes.
create table if not exists public.store_feature_settings (
 store_id uuid not null references public.stores(id) on delete cascade,
 feature_key text not null check(feature_key in ('expense_tracking','receivables','advanced_analytics','barcode_scanner','production_tracking')),
 enabled boolean not null default true,
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id),
 primary key(store_id,feature_key)
);
comment on table public.store_feature_settings is 'Phase 1 feature configuration only. Missing rows mean enabled for backward compatibility; no runtime enforcement until a later phase.';
alter table public.store_feature_settings enable row level security;
revoke all on public.store_feature_settings from anon;
grant select,insert,update,delete on public.store_feature_settings to authenticated;
create policy store_feature_read on public.store_feature_settings for select to authenticated
using (public.is_platform_admin() or exists(select 1 from public.store_members m where m.store_id=store_feature_settings.store_id and m.user_id=auth.uid()));
create policy store_feature_admin_insert on public.store_feature_settings for insert to authenticated with check (public.is_platform_admin());
create policy store_feature_admin_update on public.store_feature_settings for update to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy store_feature_admin_delete on public.store_feature_settings for delete to authenticated using (public.is_platform_admin());
-- Do not seed or overwrite customer-specific settings. Missing rows default to enabled.
create or replace function public.store_feature_enabled(p_store_id uuid,p_feature_key text)
returns boolean language sql stable security invoker set search_path='' as $$
 select case when p_feature_key not in ('expense_tracking','receivables','advanced_analytics','barcode_scanner','production_tracking') then false
 else coalesce((select s.enabled from public.store_feature_settings s where s.store_id=p_store_id and s.feature_key=p_feature_key),true) end
 where public.is_platform_admin() or exists(select 1 from public.store_members m where m.store_id=p_store_id and m.user_id=auth.uid())
$$;
revoke all on function public.store_feature_enabled(uuid,text) from public,anon;
grant execute on function public.store_feature_enabled(uuid,text) to authenticated;
