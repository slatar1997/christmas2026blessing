-- These tables and the attachments bucket belong to the Christmas 2027 project.
create function wish_security.creation_end() returns timestamptz
language sql immutable set search_path = '' as $$ select timestamptz '2027-01-01 17:00:00+00' $$;

create function wish_security.data_end() returns timestamptz
language sql immutable set search_path = '' as $$ select timestamptz '2027-01-08 17:00:00+00' $$;

alter policy public_read_wishes on public.wishes
  using (is_public and owner_deleted_at is null and statement_timestamp() < timestamptz '2027-01-08 17:00:00+00');
drop policy public_read_public_letters on public.letters;
alter policy read_wish_visibility_changes on public.wish_visibility_changes
  using (statement_timestamp() < timestamptz '2027-01-08 17:00:00+00');

-- The client only listens to the metadata-only visibility stream. Keep message bodies out
-- of the publication, including any future privileged publication subscribers.
alter publication supabase_realtime drop table public.wishes;

create function wish_security.guard_festival_content() returns trigger
language plpgsql set search_path = '' as $$
declare
  instant timestamptz := clock_timestamp();
  before_record jsonb;
  after_record jsonb;
  deleted_field text := case when tg_table_name = 'wishes' then 'owner_deleted_at' else 'deleted_at' end;
begin
  if instant < wish_security.creation_end() then return new; end if;
  if instant < wish_security.data_end() and tg_op = 'UPDATE' and tg_table_name in ('wishes','letters','globes','gifts') then
    before_record := to_jsonb(old);
    after_record := to_jsonb(new);
    if before_record->>deleted_field is null and after_record->>deleted_field is not null then
      if tg_table_name = 'wishes' and after_record->>'is_public' = 'false'
        and before_record - deleted_field - 'is_public' = after_record - deleted_field - 'is_public' then
        return new;
      elsif tg_table_name <> 'wishes' and before_record - deleted_field = after_record - deleted_field then
        return new;
      end if;
    end if;
  end if;
  raise sqlstate '55000' using message = 'Festival content is read-only';
end;
$$;

do $$
declare target text;
begin
  foreach target in array array['wishes','letters','globes','gifts','gift_uploads','letter_uploads','wish_reports'] loop
    execute format('create trigger festival_write_window before insert or update on public.%I
      for each row execute function wish_security.guard_festival_content()', target);
  end loop;
end;
$$;

create or replace function public.take_letter_budget(p_actor text, p_kind text)
returns boolean language plpgsql set search_path = '' as $$
declare
  allowed integer;
  ceiling integer := case p_kind when 'letter' then 12 when 'upload' then 30 when 'preview' then 90 end;
begin
  if ceiling is null or p_actor is null or p_actor !~ '^[0-9a-f]{64}$' then return false; end if;
  insert into public.letter_request_limits as limits values
    (p_actor,p_kind,date_trunc('hour', statement_timestamp()),1)
    on conflict (actor,kind,bucket) do update set used=limits.used+1
    where limits.used < ceiling
    returning used into allowed;
  return allowed is not null;
end;
$$;

create table wish_security.festival_cleanup_files (
  path text primary key,
  lease uuid,
  lease_until timestamptz
);
alter table wish_security.festival_cleanup_files enable row level security;
revoke all on wish_security.festival_cleanup_files from public, anon, authenticated, service_role;

create function wish_security.festival_gift_photo_paths(p_value text) returns setof text
language plpgsql immutable set search_path = '' as $$
declare parsed jsonb;
begin
  if p_value is null then return; end if;
  if left(p_value,1) = '[' then
    begin
      parsed := p_value::jsonb;
    exception when invalid_text_representation then
      return;
    end;
    return query select value from jsonb_array_elements_text(parsed) as entry(value) limit 2;
  else
    return next p_value;
  end if;
end;
$$;

create function wish_security.festival_photo_path(p_path text) returns boolean
language sql immutable set search_path = '' as $$
  select p_path ~ '^(?:(?:letters|gifts)/)?[0-9]{4}-[0-9]{2}-[0-9]{2}/[a-f0-9-]{36}\.(jpg|png|webp)$'
$$;

-- The dedicated bucket has two generated prefixes and a legacy root namespace.
-- Unreferenced objects are only eligible if they match the uploader's UUID v4 naming
-- convention and were dated no later than the 2027 creation window.
create function wish_security.festival_orphan_name(p_path text) returns boolean
language sql immutable set search_path = '' as $$
  select regexp_replace(p_path, '^(letters|gifts)/', '') ~
    '^[0-9]{4}-[0-9]{2}-[0-9]{2}/[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}\.(jpg|png|webp)$'
    and left(regexp_replace(p_path, '^(letters|gifts)/', ''),10) <= '2027-01-01'
$$;

create function public.festival_cleanup_report() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uploads bigint;
begin
  select count(*) into uploads from (
    select path from public.gift_uploads
    union select path from public.letter_uploads
    union select photo_path from public.letters
    union select second_photo_path from public.letters
    union select wish_security.festival_gift_photo_paths(photo_path) from public.gifts
    union select path from wish_security.festival_cleanup_files
    union select name from storage.objects where bucket_id = 'attachments' and wish_security.festival_orphan_name(name)
  ) records where wish_security.festival_photo_path(path);
  return jsonb_build_object(
    'wishes', (select count(*) from public.wishes),
    'letters', (select count(*) from public.letters),
    'globes', (select count(*) from public.globes),
    'gifts', (select count(*) from public.gifts),
    'letterUploads', (select count(*) from public.letter_uploads),
    'giftUploads', (select count(*) from public.gift_uploads),
    'ownership', (select count(*) from wish_security.wish_owners),
    'reports', (select count(*) from public.wish_reports),
    'otherRecords', (select count(*) from wish_security.request_activity) + (select count(*) from wish_security.wish_edits)
      + (select count(*) from public.wish_visibility_changes) + (select count(*) from public.letter_request_limits)
      + (select count(*) from public.letter_management_requests) + (select count(*) from public.gift_requests)
      + (select count(*) from public.snow_globe_requests),
    'files', uploads
  );
end;
$$;

create function public.festival_cleanup_batch(p_lease uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  candidate text;
  qualified text;
  removed integer;
  paths jsonb;
begin
  if clock_timestamp() < wish_security.data_end() then return jsonb_build_object('status','too_early'); end if;
  if p_lease is null or not pg_try_advisory_xact_lock(20270109, 7) then
    return jsonb_build_object('status','busy');
  end if;

  -- Lease one batch at a time while the application calls the supported Storage API.
  if exists (select 1 from wish_security.festival_cleanup_files where lease_until > clock_timestamp()) then
    return jsonb_build_object('status','busy');
  end if;
  if not exists (select 1 from wish_security.festival_cleanup_files) then
    -- Copy paths into the outbox in the same transaction that removes their references.
    -- Storage is never modified through SQL.
    foreach qualified in array array[
      'public.gift_uploads','public.letter_uploads','public.gifts','public.letters','public.globes',
      'public.wish_reports','wish_security.wish_edits','wish_security.wish_owners','public.wishes',
      'public.wish_visibility_changes','wish_security.request_activity','public.letter_request_limits',
      'public.letter_management_requests','public.gift_requests','public.snow_globe_requests'
    ] loop
      candidate := case qualified
        when 'public.gift_uploads' then 'returning path'
        when 'public.letter_uploads' then 'returning path'
        when 'public.gifts' then 'returning photo_path'
        when 'public.letters' then 'returning photo_path, second_photo_path'
        else 'returning 1'
      end;
      if qualified in ('public.letters','public.gifts','public.gift_uploads','public.letter_uploads') then
        execute format(
          'with batch as (delete from %1$s where ctid in (select ctid from %1$s limit 150) %2$s),
           queued as (
             insert into wish_security.festival_cleanup_files(path)
             select path from (%3$s) files where wish_security.festival_photo_path(path)
             on conflict do nothing
           ) select count(*) from batch',
          qualified, candidate,
          case qualified
            when 'public.gifts' then 'select wish_security.festival_gift_photo_paths(photo_path) as path from batch'
            when 'public.letters' then 'select photo_path as path from batch union select second_photo_path from batch'
            else 'select path from batch'
          end
        ) into removed;
      else
        execute format('delete from %1$s where ctid in (select ctid from %1$s limit 150)', qualified);
        get diagnostics removed = row_count;
      end if;
      if removed > 0 then
        return jsonb_build_object('status','records','table',qualified,'removed',removed);
      end if;
    end loop;

    insert into wish_security.festival_cleanup_files(path)
      select name from storage.objects where bucket_id = 'attachments'
        and wish_security.festival_orphan_name(name)
      order by name limit 75 on conflict do nothing;
  end if;
  with claimed as (
    update wish_security.festival_cleanup_files
    set lease = p_lease, lease_until = clock_timestamp() + interval '5 minutes'
    where path in (select path from wish_security.festival_cleanup_files order by path limit 75)
    returning path
  ) select jsonb_agg(path) into paths from claimed;
  if paths is null then return jsonb_build_object('status','done'); end if;
  return jsonb_build_object('status','storage','paths',paths);
end;
$$;

create function public.festival_finish_storage(p_lease uuid, p_success boolean) returns integer
language plpgsql security definer set search_path = '' as $$
declare affected integer := 0;
begin
  if clock_timestamp() < wish_security.data_end() then return 0; end if;
  if p_success then
    delete from wish_security.festival_cleanup_files as queued
    where lease = p_lease and not exists (
      select 1 from storage.objects as object
      where object.bucket_id = 'attachments' and object.name = queued.path
    );
    get diagnostics affected = row_count;
  end if;
  update wish_security.festival_cleanup_files set lease = null, lease_until = null where lease = p_lease;
  if not p_success then
    get diagnostics affected = row_count;
  end if;
  return affected;
end;
$$;

revoke all on function public.festival_cleanup_report(), public.festival_cleanup_batch(uuid),
  public.festival_finish_storage(uuid, boolean) from public, anon, authenticated;
grant execute on function public.festival_cleanup_report(), public.festival_cleanup_batch(uuid),
  public.festival_finish_storage(uuid, boolean) to service_role;

alter table public.letter_uploads add column upload_key uuid, add column content_hash text;
alter table public.gift_uploads add column upload_key uuid, add column content_hash text;
create unique index letter_upload_request_idx on public.letter_uploads(owner_hash, upload_key) where upload_key is not null;
create unique index gift_upload_request_idx on public.gift_uploads(owner_hash, draft_id, upload_key) where upload_key is not null;

revoke all on function wish_security.creation_end(), wish_security.data_end(), wish_security.guard_festival_content(),
  wish_security.festival_photo_path(text), wish_security.festival_gift_photo_paths(text),
  wish_security.festival_orphan_name(text) from public, anon, authenticated;
grant execute on function wish_security.creation_end(), wish_security.data_end(),
  wish_security.guard_festival_content() to service_role;
