-- Tighten table grants: TRUNCATE bypasses RLS and must not be available to app roles.
revoke truncate,references,trigger on public.store_feature_settings from public,anon,authenticated;
