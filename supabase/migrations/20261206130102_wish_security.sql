-- Server RPCs are the only application write path. Dashboard operators retain their database privileges.
create schema if not exists wish_security;
revoke all on schema wish_security from public, anon, authenticated;
grant usage on schema wish_security to service_role;

create table wish_security.request_activity (
  actor text not null,
  kind text not null check (kind in ('wish', 'report')),
  happened_at timestamptz not null,
  fingerprint text
);
create index request_activity_actor_kind_time_idx
  on wish_security.request_activity (actor, kind, happened_at);
create index request_activity_time_idx on wish_security.request_activity (happened_at);
alter table wish_security.request_activity enable row level security;
revoke all on wish_security.request_activity from public, anon, authenticated, service_role;

create table public.wish_reports (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references public.wishes(id) on delete cascade,
  reporter_key text not null,
  reason text not null check (reason in ('spam', 'abuse', 'privacy', 'other')),
  review_state text not null default 'pending' check (review_state in ('pending', 'dismissed', 'hidden', 'restored')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (wish_id, reporter_key)
);
create index wish_reports_pending_idx on public.wish_reports (created_at) where review_state = 'pending';
alter table public.wish_reports enable row level security;
revoke all on public.wish_reports from public, anon, authenticated, service_role;

-- A row contains only a location and a revision so notifying listeners cannot expose hidden text.
create table public.wish_visibility_changes (
  location_id text primary key,
  revision bigint not null default 1
);
alter table public.wish_visibility_changes enable row level security;
revoke all on public.wish_visibility_changes from public, anon, authenticated, service_role;
grant select on public.wish_visibility_changes to anon, authenticated;
create policy read_wish_visibility_changes on public.wish_visibility_changes
  for select to anon, authenticated using (true);
alter publication supabase_realtime add table public.wish_visibility_changes;

revoke insert, update, delete, truncate on public.wishes from public, anon, authenticated, service_role;
revoke all on function public.hang_community_wish(text, integer, text, text, text, text)
  from public, anon, authenticated, service_role;

create function wish_security.take_budget(p_actor text, p_kind text, p_fingerprint text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  stamp timestamptz;
  short_window interval := case when p_kind = 'wish' then interval '1 minute' else interval '10 minutes' end;
  short_limit integer := case when p_kind = 'wish' then 6 else 4 end;
  hour_limit integer := case when p_kind = 'wish' then 24 else 12 end;
  short_count integer;
  hour_count integer;
  repeated_count integer;
  first_short timestamptz;
  first_hour timestamptz;
  retry_at timestamptz;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_kind || ':' || p_actor, 109));
  stamp := pg_catalog.clock_timestamp();
  delete from wish_security.request_activity
  where actor = p_actor and kind = p_kind and happened_at <= stamp - interval '1 hour';

  select count(*) filter (where happened_at > stamp - short_window),
         count(*),
         count(*) filter (where fingerprint = p_fingerprint and happened_at > stamp - interval '5 minutes'),
         min(happened_at) filter (where happened_at > stamp - short_window),
         min(happened_at)
    into short_count, hour_count, repeated_count, first_short, first_hour
  from wish_security.request_activity
  where actor = p_actor and kind = p_kind and happened_at > stamp - interval '1 hour';

  if short_count >= short_limit or hour_count >= hour_limit then
    retry_at := greatest(
      case when short_count >= short_limit then first_short + short_window end,
      case when hour_count >= hour_limit then first_hour + interval '1 hour' end
    );
    return jsonb_build_object('status', 'rate_limited',
      'retry_after', greatest(1, ceil(extract(epoch from retry_at - stamp))::integer));
  end if;

  insert into wish_security.request_activity (actor, kind, happened_at, fingerprint)
    values (p_actor, p_kind, stamp, p_fingerprint);
  if p_kind = 'wish' and repeated_count >= 2 then
    return jsonb_build_object('status', 'repeated', 'retry_after', 300);
  end if;
  return null;
end;
$$;
revoke all on function wish_security.take_budget(text, text, text) from public, anon, authenticated, service_role;

create function wish_security.submit_wish(
  p_actor text, p_fingerprint text, p_location_id text, p_anchor_index integer,
  p_ornament_type text, p_sender_name text, p_message text, p_idempotency_key text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  saved public.wishes%rowtype;
  budget jsonb;
  result jsonb;
begin
  if p_actor is null or p_actor !~ '^[0-9a-f]{64}$'
    or p_fingerprint is null or p_fingerprint !~ '^[0-9a-f]{64}$'
    or p_idempotency_key is null or p_idempotency_key !~ '^[A-Za-z0-9_.-]{1,64}$'
    or p_location_id is null or p_location_id !~ '^[a-z0-9-]{1,80}$'
    or p_anchor_index is null or p_anchor_index not between 0 and 11
    or p_ornament_type is null or p_ornament_type not in ('cranberry', 'starlight', 'evergreen', 'bell')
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
revoke all on function wish_security.submit_wish(text,text,text,integer,text,text,text,text) from public, anon, authenticated;
grant execute on function wish_security.submit_wish(text,text,text,integer,text,text,text,text) to service_role;

create function public.submit_protected_wish(
  p_actor text, p_fingerprint text, p_location_id text, p_anchor_index integer,
  p_ornament_type text, p_sender_name text, p_message text, p_idempotency_key text
)
returns jsonb language sql security invoker set search_path = '' as $$
  select wish_security.submit_wish(
    p_actor, p_fingerprint, p_location_id, p_anchor_index, p_ornament_type, p_sender_name, p_message, p_idempotency_key
  );
$$;
revoke all on function public.submit_protected_wish(text,text,text,integer,text,text,text,text) from public, anon, authenticated;
grant execute on function public.submit_protected_wish(text,text,text,integer,text,text,text,text) to service_role;

create function wish_security.report_wish(p_actor text, p_wish_id uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare budget jsonb;
begin
  if p_actor is null or p_actor !~ '^[0-9a-f]{64}$'
    or p_wish_id is null or p_reason is null or p_reason not in ('spam', 'abuse', 'privacy', 'other')
  then return jsonb_build_object('status', 'invalid'); end if;

  budget := wish_security.take_budget(p_actor, 'report', null);
  if budget is not null then return budget; end if;

  perform 1 from public.wishes where id = p_wish_id and is_public for share;
  if not found then return jsonb_build_object('status', 'not_found'); end if;

  insert into public.wish_reports (wish_id, reporter_key, reason) values (p_wish_id, p_actor, p_reason)
    on conflict (wish_id, reporter_key) do nothing;
  if not found then return jsonb_build_object('status', 'duplicate'); end if;
  return jsonb_build_object('status', 'reported');
end;
$$;
revoke all on function wish_security.report_wish(text,uuid,text) from public, anon, authenticated;
grant execute on function wish_security.report_wish(text,uuid,text) to service_role;

create function public.report_public_wish(p_actor text, p_wish_id uuid, p_reason text)
returns jsonb language sql security invoker set search_path = '' as $$
  select wish_security.report_wish(p_actor, p_wish_id, p_reason);
$$;
revoke all on function public.report_public_wish(text,uuid,text) from public, anon, authenticated;
grant execute on function public.report_public_wish(text,uuid,text) to service_role;

create function wish_security.announce_visibility_change()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  insert into public.wish_visibility_changes (location_id) values (new.location_id)
    on conflict (location_id) do update set revision = public.wish_visibility_changes.revision + 1;
  return new;
end;
$$;
revoke all on function wish_security.announce_visibility_change() from public, anon, authenticated, service_role;
create trigger publish_wish_visibility_change after update of is_public on public.wishes
  for each row when (old.is_public is distinct from new.is_public)
  execute function wish_security.announce_visibility_change();

-- Run from the Dashboard SQL editor as a database operator. Dismissing a report preserves current visibility.
create function wish_security.review_wish(p_wish_id uuid, p_decision text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_decision is null or p_decision not in ('dismissed', 'hidden', 'restored') then
    raise exception 'Invalid wish review decision';
  end if;
  perform 1 from public.wishes where id = p_wish_id for update;
  if not found then raise exception 'Wish not found'; end if;

  if p_decision <> 'dismissed' then
    update public.wishes set is_public = p_decision = 'restored' where id = p_wish_id;
  end if;

  update public.wish_reports set review_state = p_decision, reviewed_at = now()
  where wish_id = p_wish_id and (review_state = 'pending' or
    (p_decision = 'restored' and review_state = 'hidden'));
end;
$$;
revoke all on function wish_security.review_wish(uuid,text) from public, anon, authenticated, service_role;
