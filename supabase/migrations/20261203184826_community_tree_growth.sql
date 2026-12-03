create index if not exists wishes_public_anchor_id_idx
  on public.wishes (location_id, anchor_index, id) where is_public;

create index if not exists wishes_public_history_idx
  on public.wishes (location_id, created_at desc, id desc) where is_public;

-- Keep the current public selections where possible. For the remaining branches, seek to
-- a per-visit UUID pivot and wrap around. An old branch can have any number of saved wishes.
create function public.read_community_tree(
  p_location_id text, p_capacity integer, p_pivot uuid, p_keep uuid[]
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with preferred as (
    select distinct on (wish.anchor_index) wish.anchor_index, wish.id
    from unnest(p_keep) with ordinality as requested(id, priority)
    join public.wishes as wish on wish.id = requested.id
    where wish.location_id = p_location_id and wish.is_public
    order by wish.anchor_index, requested.priority
  ), selected as (
    select slot.anchor_index, coalesce(preferred.id, after_pivot.id, first_id.id) as id
    from generate_series(0, least(p_capacity, 32) - 1) as slot(anchor_index)
    left join preferred using (anchor_index)
    left join lateral (
      select wish.id from public.wishes as wish
      where preferred.id is null and wish.is_public and wish.location_id = p_location_id
        and wish.anchor_index = slot.anchor_index and wish.id >= p_pivot
      order by wish.id limit 1
    ) as after_pivot on true
    left join lateral (
      select wish.id from public.wishes as wish
      where preferred.id is null and after_pivot.id is null and wish.is_public
        and wish.location_id = p_location_id and wish.anchor_index = slot.anchor_index
      order by wish.id limit 1
    ) as first_id on true
  )
  select jsonb_build_object(
    'totalHangs', (select count(*) from public.wishes where location_id = p_location_id and is_public),
    'wishes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', wish.id, 'location_id', wish.location_id, 'anchor_index', wish.anchor_index,
        'ornament_type', wish.ornament_type, 'sender_name', wish.sender_name,
        'message', wish.message, 'created_at', wish.created_at
      ) order by selected.anchor_index)
      from selected join public.wishes as wish on wish.id = selected.id
    ), '[]'::jsonb)
  );
$$;

create function public.hang_community_wish(
  p_location_id text, p_anchor_index integer, p_ornament_type text,
  p_sender_name text, p_message text, p_idempotency_key text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  saved public.wishes%rowtype;
begin
  insert into public.wishes (location_id, anchor_index, ornament_type, sender_name, message, idempotency_key)
  values (p_location_id, p_anchor_index, p_ornament_type, p_sender_name, p_message, p_idempotency_key)
  on conflict (idempotency_key) do nothing
  returning * into saved;

  if not found then
    -- A separate statement sees the committed winner after an overlapping insert.
    select * into saved from public.wishes where idempotency_key = p_idempotency_key;
    if not found or not saved.is_public or
      (saved.location_id, saved.anchor_index, saved.ornament_type, saved.sender_name, saved.message)
      is distinct from (p_location_id, p_anchor_index, p_ornament_type, p_sender_name, p_message)
    then
      return null;
    end if;
  end if;

  return jsonb_build_object(
    'id', saved.id, 'location_id', saved.location_id, 'anchor_index', saved.anchor_index,
    'ornament_type', saved.ornament_type, 'sender_name', saved.sender_name,
    'message', saved.message, 'created_at', saved.created_at
  );
end;
$$;

revoke execute on function public.read_community_tree(text, integer, uuid, uuid[]) from public, anon, authenticated;
revoke execute on function public.hang_community_wish(text, integer, text, text, text, text) from public, anon, authenticated;
grant execute on function public.read_community_tree(text, integer, uuid, uuid[]) to service_role;
grant execute on function public.hang_community_wish(text, integer, text, text, text, text) to service_role;
