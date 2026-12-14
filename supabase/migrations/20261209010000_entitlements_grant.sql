-- New projects don't grant table access to the API roles by default. Signed-in users may read
-- (row level security still limits them to their own row); anon gets nothing.
grant select on public.entitlements to authenticated;
