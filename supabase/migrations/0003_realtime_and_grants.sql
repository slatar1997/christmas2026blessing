-- Grant service_role access and enable Supabase Realtime on public.wishes
grant select, insert, update, delete on public.wishes, public.letters, public.globes, public.gifts to service_role;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'wishes'
  ) then
    alter publication supabase_realtime add table public.wishes;
  end if;
end $$;
