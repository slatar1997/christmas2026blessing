-- Authoritative public-wish thresholds, shared by the write check and read snapshot.
create function wish_security.tree_progression(p_total bigint, p_max_anchors integer)
returns jsonb language sql immutable set search_path = '' as $$
  with levels(level, threshold, capacity) as (values
      (1, 0, 12),
      (2, 1, 16),
      (3, 10, 20),
      (4, 25, 24),
      (5, 50, 28),
      (6, 100, 32)
  ), ranked as (
    select level, threshold, capacity, lead(threshold) over (order by level) as next_threshold,
      lead(capacity) over (order by level) as next_capacity from levels
  )
  select jsonb_build_object(
    'level', level, 'capacity', least(capacity,p_max_anchors), 'maxCapacity', p_max_anchors,
    'totalHangs', p_total, 'nextThreshold', next_threshold,
    'remainingWishes', coalesce(next_threshold - p_total, 0),
    'progress', coalesce(floor(100.0 * p_total / next_threshold), 100),
    'additionalAnchors', coalesce(least(next_capacity,p_max_anchors) - least(capacity,p_max_anchors), 0)
  ) from ranked where p_total >= threshold order by level desc limit 1;
$$;
revoke all on function wish_security.tree_progression(bigint,integer) from public, anon, authenticated;
grant execute on function wish_security.tree_progression(bigint,integer) to service_role;

create function wish_security.lock_tree_visibility()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(old.location_id, 110));
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function wish_security.lock_tree_visibility() from public, anon, authenticated, service_role;
create trigger lock_wish_visibility before update of is_public on public.wishes
  for each row when (old.is_public is distinct from new.is_public)
  execute function wish_security.lock_tree_visibility();
create trigger lock_removed_public_wish before delete on public.wishes
  for each row when (old.is_public) execute function wish_security.lock_tree_visibility();

create or replace function wish_security.submit_wish(
  p_actor text, p_fingerprint text, p_location_id text, p_anchor_index integer,
  p_ornament_type text, p_sender_name text, p_message text, p_idempotency_key text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  saved public.wishes%rowtype;
  budget jsonb;
  result jsonb;
  unlocked integer;
begin
  if p_actor is null or p_actor !~ '^[0-9a-f]{64}$'
    or p_fingerprint is null or p_fingerprint !~ '^[0-9a-f]{64}$'
    or p_idempotency_key is null or p_idempotency_key !~ '^[A-Za-z0-9_.-]{1,64}$'
    or p_location_id is null or p_location_id !~ '^[a-z0-9-]{1,80}$'
    or p_anchor_index is null or p_anchor_index not between 0 and 31
    or not wish_security.valid_ornament(p_ornament_type)
    or p_message is null or char_length(btrim(p_message)) not between 1 and 140
    or char_length(p_sender_name) > 40
    or (p_message || coalesce(p_sender_name, '')) ~* '<[[:space:]]*/?[[:space:]]*[a-z][^>]*>'
  then return jsonb_build_object('status', 'invalid'); end if;

  -- Serialize retries even if the same browser is now on a different network.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_idempotency_key, 108));
  select * into saved from public.wishes where idempotency_key = p_idempotency_key;
  if found then
    if not saved.is_public or
      (saved.location_id, saved.anchor_index, saved.ornament_type, saved.sender_name, saved.message) is distinct from
      (p_location_id, p_anchor_index, p_ornament_type, p_sender_name, p_message)
    then return jsonb_build_object('status', 'conflict'); end if;
  else
    -- Serialize all accepted submissions with visibility changes in the same location.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_location_id, 110));
    if p_anchor_index >= 12 then
      select (wish_security.tree_progression(count(*), 32)->>'capacity')::integer into unlocked
      from public.wishes where location_id = p_location_id and is_public;
      if p_anchor_index >= unlocked then
        return jsonb_build_object('status', 'anchor_locked', 'capacity', unlocked);
      end if;
    end if;
    budget := wish_security.take_budget(p_actor, 'wish', p_fingerprint);
    if budget is not null then return budget; end if;
  end if;

  result := public.hang_community_wish(
    p_location_id, p_anchor_index, p_ornament_type, p_sender_name, p_message, p_idempotency_key
  );
  if result is null then return jsonb_build_object('status', 'conflict'); end if;
  return jsonb_build_object('status', 'saved', 'wish', result);
end;
$$;

create or replace function public.read_community_tree(
  p_location_id text, p_capacity integer, p_pivot uuid, p_keep uuid[]
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with counts as (
    select anchor_index, count(*) as total
    from public.wishes where location_id = p_location_id and is_public
    group by anchor_index
  ), preferred as (
    select distinct on (wish.anchor_index) wish.anchor_index, wish.id
    from unnest(p_keep) with ordinality as requested(id, priority)
    join public.wishes as wish on wish.id = requested.id
    where wish.location_id = p_location_id and wish.is_public
    order by wish.anchor_index, requested.priority
  ), selected as (
    select slot.anchor_index, coalesce(preferred.id, after_pivot.id, first_id.id) as id
    from (select anchor_index from counts where anchor_index < least(p_capacity, 32)) as slot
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
    'totalHangs', (select coalesce(sum(total), 0) from counts),
    'growth', (select wish_security.tree_progression(coalesce(sum(total), 0)::bigint, least(p_capacity, 32))
      || jsonb_build_object('occupiedAnchors', count(*) filter (where anchor_index < p_capacity)) from counts),
    'branchCounts', coalesce((select jsonb_object_agg(anchor_index, total) from counts), '{}'::jsonb),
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
