-- Extend the existing public invalidation channel with identifiers only.
alter table public.wish_visibility_changes
  add column event_kind text not null default 'visibility'
    check (event_kind in ('created', 'hidden', 'restored', 'visibility')),
  add column anchor_index integer,
  add column wish_id uuid;

create or replace function wish_security.announce_visibility_change()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  kind text;
begin
  if tg_op = 'INSERT' then
    if not new.is_public then return new; end if;
    kind := 'created';
  elsif new.is_public then
    kind := 'restored';
  else
    kind := 'hidden';
  end if;
  insert into public.wish_visibility_changes (location_id, event_kind, anchor_index, wish_id)
  values (new.location_id, kind, new.anchor_index, new.id)
  on conflict (location_id) do update set
    revision = public.wish_visibility_changes.revision + 1,
    event_kind = excluded.event_kind,
    anchor_index = excluded.anchor_index,
    wish_id = excluded.wish_id;
  return new;
end;
$$;

create trigger publish_new_public_wish after insert on public.wishes
  for each row execute function wish_security.announce_visibility_change();
