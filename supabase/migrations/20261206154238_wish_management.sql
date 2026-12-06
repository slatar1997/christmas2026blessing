-- Private ownership credentials never appear on the public wish row or Realtime publication.
create table wish_security.wish_owners (
  wish_id uuid primary key references public.wishes(id) on delete cascade,
  owner_hash text not null check (owner_hash ~ '^[0-9a-f]{64}$')
);
create index wish_owners_owner_cursor_idx on wish_security.wish_owners (owner_hash, wish_id desc);
alter table wish_security.wish_owners enable row level security;
revoke all on wish_security.wish_owners from public, anon, authenticated, service_role;

create table wish_security.wish_edits (
  id bigint generated always as identity primary key,
  wish_id uuid not null references public.wishes(id) on delete cascade,
  previous_sender_name text,
  previous_message text not null,
  edited_at timestamptz not null default now()
);
create index wish_edits_wish_idx on wish_security.wish_edits (wish_id);
alter table wish_security.wish_edits enable row level security;
revoke all on wish_security.wish_edits from public, anon, authenticated, service_role;

alter table public.wishes add column owner_deleted_at timestamptz,
  add constraint deleted_wishes_are_private check (owner_deleted_at is null or not is_public);

create function wish_security.submit_owned_wish(
  p_actor text, p_fingerprint text, p_location_id text, p_anchor_index integer,
  p_ornament_type text, p_sender_name text, p_message text, p_idempotency_key text, p_owner_hash text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  existing_id uuid;
  result jsonb;
begin
  if p_owner_hash is null or p_owner_hash !~ '^[0-9a-f]{64}$' or
    p_idempotency_key is null or p_idempotency_key !~ '^[A-Za-z0-9_.-]{1,64}$'
  then return jsonb_build_object('status', 'invalid'); end if;

  -- The existing submission function takes the same transaction lock on every retry.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_idempotency_key, 108));
  select id into existing_id from public.wishes where idempotency_key = p_idempotency_key;
  if existing_id is not null and not exists (
    select 1 from wish_security.wish_owners where wish_id = existing_id and owner_hash = p_owner_hash
  ) then return jsonb_build_object('status', 'conflict'); end if;

  result := wish_security.submit_wish(p_actor, p_fingerprint, p_location_id, p_anchor_index,
    p_ornament_type, p_sender_name, p_message, p_idempotency_key);
  if existing_id is null and result->>'status' = 'saved' then
    insert into wish_security.wish_owners (wish_id, owner_hash)
    values ((result->'wish'->>'id')::uuid, p_owner_hash);
  end if;
  return result;
end;
$$;

create function wish_security.read_owned_wishes(p_owner_hash text, p_before uuid)
returns table (
  id uuid, location_id text, anchor_index integer, ornament_type text,
  sender_name text, message text, created_at timestamptz, status text
)
language sql stable security definer set search_path = '' as $$
  select w.id, w.location_id, w.anchor_index, w.ornament_type, w.sender_name, w.message, w.created_at,
    case when w.is_public then 'published' else 'hidden' end
  from wish_security.wish_owners o
  join public.wishes w on w.id = o.wish_id
  where o.owner_hash = p_owner_hash and (p_before is null or o.wish_id < p_before)
    and w.owner_deleted_at is null
  order by o.wish_id desc limit 25;
$$;

create function wish_security.manage_owned_wish(
  p_action text, p_wish_id uuid, p_owner_hash text, p_actor text,
  p_fingerprint text, p_sender_name text, p_message text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  saved public.wishes%rowtype;
  budget jsonb;
begin
  if p_action is null or p_action not in ('edit','delete') or p_owner_hash is null or
    p_owner_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('status', 'invalid'); end if;
  select w.* into saved from public.wishes w
  join wish_security.wish_owners o on o.wish_id = w.id
  where w.id = p_wish_id and o.owner_hash = p_owner_hash
  for update of w;
  if not found then return jsonb_build_object('status', 'not_found'); end if;

  if p_action = 'delete' then
    if saved.owner_deleted_at is null then
      update public.wishes set owner_deleted_at = now(), is_public = false where id = saved.id;
    end if;
    return jsonb_build_object('status', 'deleted');
  end if;

  if saved.owner_deleted_at is not null then return jsonb_build_object('status', 'not_found'); end if;
  if p_actor is null or p_actor !~ '^[0-9a-f]{64}$' or p_fingerprint is null or
    p_fingerprint !~ '^[0-9a-f]{64}$' or p_message is null or char_length(btrim(p_message)) not between 1 and 140 or
    char_length(p_sender_name) > 40 or p_sender_name ~ '[\r\n\t]' or
    (p_message || coalesce(p_sender_name, '')) ~* '<[[:space:]]*/?[[:space:]]*[a-z][^>]*>'
  then return jsonb_build_object('status', 'invalid'); end if;

  if (saved.sender_name, saved.message) is distinct from (p_sender_name, p_message) then
    -- The server supplies a separate network key for edits. Reuse the existing wish budget and spam fingerprint.
    budget := wish_security.take_budget(p_actor, 'wish', p_fingerprint);
    if budget is not null then return budget; end if;
    insert into wish_security.wish_edits (wish_id, previous_sender_name, previous_message)
      values (saved.id, saved.sender_name, saved.message);
    update public.wishes set sender_name = p_sender_name, message = p_message where id = saved.id;
  end if;
  return jsonb_build_object('status', 'edited', 'visibility', case when saved.is_public then 'published' else 'hidden' end);
end;
$$;

create function public.submit_owned_wish(
  p_actor text, p_fingerprint text, p_location_id text, p_anchor_index integer,
  p_ornament_type text, p_sender_name text, p_message text, p_idempotency_key text, p_owner_hash text
)
returns jsonb language sql set search_path = '' as $$
  select wish_security.submit_owned_wish(p_actor, p_fingerprint, p_location_id, p_anchor_index,
    p_ornament_type, p_sender_name, p_message, p_idempotency_key, p_owner_hash);
$$;

create function public.read_owned_wishes(p_owner_hash text, p_before uuid)
returns table (
  id uuid, location_id text, anchor_index integer, ornament_type text,
  sender_name text, message text, created_at timestamptz, status text
)
language sql stable set search_path = '' as $$
  select * from wish_security.read_owned_wishes(p_owner_hash, p_before);
$$;

create function public.manage_owned_wish(
  p_action text, p_wish_id uuid, p_owner_hash text, p_actor text,
  p_fingerprint text, p_sender_name text, p_message text
)
returns jsonb language sql set search_path = '' as $$
  select wish_security.manage_owned_wish(p_action, p_wish_id, p_owner_hash, p_actor,
    p_fingerprint, p_sender_name, p_message);
$$;

revoke all on function wish_security.submit_owned_wish(text,text,text,integer,text,text,text,text,text),
  wish_security.read_owned_wishes(text,uuid), wish_security.manage_owned_wish(text,uuid,text,text,text,text,text),
  public.submit_owned_wish(text,text,text,integer,text,text,text,text,text),
  public.read_owned_wishes(text,uuid), public.manage_owned_wish(text,uuid,text,text,text,text,text)
from public, anon, authenticated;
grant execute on function wish_security.submit_owned_wish(text,text,text,integer,text,text,text,text,text),
  wish_security.read_owned_wishes(text,uuid), wish_security.manage_owned_wish(text,uuid,text,text,text,text,text),
  public.submit_owned_wish(text,text,text,integer,text,text,text,text,text),
  public.read_owned_wishes(text,uuid), public.manage_owned_wish(text,uuid,text,text,text,text,text)
to service_role;

alter table public.wish_visibility_changes
  drop constraint wish_visibility_changes_event_kind_check,
  add constraint wish_visibility_changes_event_kind_check
    check (event_kind in ('created','hidden','restored','visibility','edited','deleted'));

create or replace function wish_security.announce_visibility_change()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
  kind text;
begin
  if tg_op = 'INSERT' then
    if not new.is_public then return new; end if;
    kind := 'created';
  elsif not new.is_public then
    if not old.is_public then return new; end if;
    kind := case when new.owner_deleted_at is not null then 'deleted' else 'hidden' end;
  elsif not old.is_public then
    kind := 'restored';
  else
    kind := 'edited';
  end if;

  insert into public.wish_visibility_changes (location_id, event_kind, anchor_index, wish_id)
  values (new.location_id, kind, new.anchor_index, new.id)
  on conflict (location_id) do update set
    revision = public.wish_visibility_changes.revision + 1,
    event_kind = excluded.event_kind, anchor_index = excluded.anchor_index, wish_id = excluded.wish_id;
  return new;
end;
$$;

create trigger publish_public_wish_edit after update of sender_name, message on public.wishes
  for each row when (old.is_public and new.is_public and
    ((old.sender_name, old.message) is distinct from (new.sender_name, new.message)))
  execute function wish_security.announce_visibility_change();

create or replace function wish_security.review_wish(p_wish_id uuid, p_decision text)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  deleted_at timestamptz;
begin
  if p_decision is null or p_decision not in ('dismissed', 'hidden', 'restored') then
    raise exception 'Invalid wish review decision';
  end if;
  select owner_deleted_at into deleted_at from public.wishes where id = p_wish_id for update;
  if not found then raise exception 'Wish not found'; end if;
  if p_decision = 'restored' and deleted_at is not null then
    raise exception 'Owner-deleted wishes cannot be restored';
  end if;
  if p_decision <> 'dismissed' then
    update public.wishes set is_public = p_decision = 'restored' where id = p_wish_id;
  end if;
  update public.wish_reports set review_state = p_decision, reviewed_at = now()
  where wish_id = p_wish_id and (review_state = 'pending' or
    (p_decision = 'restored' and review_state = 'hidden'));
end;
$$;

