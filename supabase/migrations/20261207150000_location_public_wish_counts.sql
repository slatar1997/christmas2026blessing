create function public.read_location_public_wish_counts()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(location_id, wish_count), '{}'::jsonb)
  from (
    select location_id, count(*) as wish_count
    from public.wishes
    where is_public = true
    group by location_id
  ) as counts;
$$;

revoke all on function public.read_location_public_wish_counts() from public, anon, authenticated;
grant execute on function public.read_location_public_wish_counts() to service_role;
