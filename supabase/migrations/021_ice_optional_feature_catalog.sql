-- Add optional Ice Temples presentation/report modules; do not change transactions or enforce toggles.
alter table public.store_feature_settings drop constraint if exists store_feature_settings_feature_key_check;
alter table public.store_feature_settings add constraint store_feature_settings_feature_key_check
 check(feature_key in ('expense_tracking','receivables','advanced_analytics','barcode_scanner','production_tracking','ice_delivery_tracking','ice_stock_history','ice_sales_trends','ice_production_comparison'));
create or replace function public.store_feature_enabled(p_store_id uuid,p_feature_key text)
returns boolean language sql stable security invoker set search_path='' as $$
 select case when p_feature_key not in ('expense_tracking','receivables','advanced_analytics','barcode_scanner','production_tracking','ice_delivery_tracking','ice_stock_history','ice_sales_trends','ice_production_comparison') then false
 else coalesce((select s.enabled from public.store_feature_settings s where s.store_id=p_store_id and s.feature_key=p_feature_key),true) end
 where public.is_platform_admin() or exists(select 1 from public.store_members m where m.store_id=p_store_id and m.user_id=auth.uid())
$$;
revoke all on function public.store_feature_enabled(uuid,text) from public,anon;
grant execute on function public.store_feature_enabled(uuid,text) to authenticated;
