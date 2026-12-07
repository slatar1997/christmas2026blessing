alter table public.gifts
  add column draft_owner text,
  add column sender_name text,
  add column visibility text not null default 'link' check (visibility in ('link','private')),
  add column deleted_at timestamptz,
  add column revision integer not null default 0;
create index gifts_owner_active_idx on public.gifts (draft_owner, created_at desc, id desc)
  where draft_owner is not null and deleted_at is null;
revoke all on public.gifts from public, anon, authenticated;

create table public.gift_uploads (
  path text primary key,
  owner_hash text not null,
  draft_id uuid not null,
  ready boolean not null default false,
  expires_at timestamptz not null default now() + interval '1 day',
  gift_id uuid references public.gifts(id)
);
create index gift_uploads_expiry_idx on public.gift_uploads(expires_at) where gift_id is null;
create index gift_uploads_gift_idx on public.gift_uploads(gift_id) where gift_id is not null;
create table public.gift_requests (
  owner_hash text not null,
  request_id uuid not null,
  actor text not null,
  digest text not null,
  token text not null,
  created_at timestamptz not null default now(),
  primary key (owner_hash,request_id)
);
create index gift_requests_actor_time_idx on public.gift_requests(actor,created_at);
alter table public.gift_uploads enable row level security;
alter table public.gift_requests enable row level security;
revoke all on public.gift_uploads,public.gift_requests from public,anon,authenticated;
grant select,insert,update,delete on public.gift_uploads to service_role;
grant select,insert,delete on public.gift_requests to service_role;

create function public.write_protected_gift(
  p_actor text,p_owner text,p_key uuid,p_digest text,p_action text,p_token text,
  p_draft uuid,p_letter_owner text,p_globe_owner text,p_data jsonb
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  previous public.gift_requests%rowtype;
  gift public.gifts%rowtype;
  photos text[];
  old_photos text[] := '{}'::text[];
  new_photos text[];
  stored_photos text;
  letter_ref uuid;
  globe_ref uuid;
  checked_count int;
begin
  if p_owner is null or p_action not in ('create','edit','delete') then
    return jsonb_build_object('status','missing');
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_owner || ':' || p_key::text, 705));
  select * into previous from public.gift_requests where owner_hash=p_owner and request_id=p_key;
  if found then
    if previous.digest<>p_digest then return jsonb_build_object('status','conflict'); end if;
    return jsonb_build_object('status','saved','token',previous.token);
  end if;

  if p_action<>'create' then
    select * into gift from public.gifts
      where share_token=p_token and draft_owner=p_owner and deleted_at is null for update;
    if not found then return jsonb_build_object('status','missing'); end if;
    if gift.revision<>(p_data->>'revision')::int then return jsonb_build_object('status','conflict'); end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_actor, 706));
  if (select count(*) from public.gift_requests where actor=p_actor and created_at>now()-interval '1 hour')>=20 then
    return jsonb_build_object('status','limited');
  end if;

  if p_action='delete' then
    update public.gifts set deleted_at=statement_timestamp() where id=gift.id;
  else
    photos := array(select jsonb_array_elements_text(p_data->'photos'));
    if gift.photo_path is not null then
      if left(gift.photo_path,1)='[' then
        old_photos := array(select jsonb_array_elements_text(gift.photo_path::jsonb));
      else old_photos := array[gift.photo_path]; end if;
    end if;
    new_photos := array(select path from unnest(photos) as x(path) where not(path=any(old_photos)));
    perform 1 from public.gift_uploads where path=any(new_photos) and owner_hash=p_owner and draft_id=p_draft
      and ready and gift_id is null and expires_at>clock_timestamp() order by path for update;
    get diagnostics checked_count = row_count;
    if checked_count<>cardinality(new_photos) then return jsonb_build_object('status','photos'); end if;
    stored_photos := case cardinality(photos) when 0 then null when 1 then photos[1] else array_to_json(photos)::text end;

    if p_data->>'letter' is not null then
      select id into letter_ref from public.letters where share_token=p_data->>'letter'
        and deleted_at is null and visibility in ('link','public','gift_only')
        and (id=gift.letter_id or draft_owner=p_letter_owner or (draft_owner is null and visibility in ('link','public')));
      if not found then return jsonb_build_object('status','attachments'); end if;
    elsif p_action='edit' and not (p_data ? 'letter') then letter_ref:=gift.letter_id; end if;

    if p_data->>'globe' is not null then
      select id into globe_ref from public.globes where share_token=p_data->>'globe'
        and deleted_at is null and visibility in ('link','gift_only')
        and (id=gift.globe_id or draft_owner=p_globe_owner or (draft_owner is null and visibility='link'));
      if not found then return jsonb_build_object('status','attachments'); end if;
    elsif p_action='edit' and not (p_data ? 'globe') then globe_ref:=gift.globe_id; end if;

    if p_action='create' then
      insert into public.gifts(share_token,draft_owner,sender_name,visibility,location_id,box_shape,paper_color,ribbon_color,
        sky_name,wish_text,photo_path,song_url,letter_id,globe_id,open_day)
      values(p_token,p_owner,p_data->>'sender',p_data->>'visibility',p_data->>'location',p_data->>'shape',p_data->>'paper',p_data->>'ribbon',
        p_data->>'recipient',p_data->>'message',stored_photos,p_data->>'song',letter_ref,globe_ref,(p_data->>'openDay')::date)
      returning * into gift;
    else
      -- Once a link exists its promised opening date stays fixed.
      update public.gifts set sender_name=p_data->>'sender', visibility=p_data->>'visibility',
        box_shape=p_data->>'shape',paper_color=p_data->>'paper',ribbon_color=p_data->>'ribbon',
        sky_name=p_data->>'recipient',wish_text=p_data->>'message',photo_path=stored_photos,song_url=p_data->>'song',
        letter_id=letter_ref,globe_id=globe_ref,revision=revision+1 where id=gift.id returning * into gift;
    end if;
    update public.gift_uploads set gift_id=gift.id where path=any(new_photos);
    update public.gift_uploads set gift_id=null,expires_at=now() where gift_id=gift.id and not(path=any(photos));
  end if;

  insert into public.gift_requests(owner_hash,request_id,actor,digest,token) values(p_owner,p_key,p_actor,p_digest,p_token);
  return jsonb_build_object('status','saved','token',p_token);
end;
$$;
revoke all on function public.write_protected_gift(text,text,uuid,text,text,text,uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.write_protected_gift(text,text,uuid,text,text,text,uuid,text,text,jsonb) to service_role;

create function public.claim_expired_gift_uploads()
returns setof text language plpgsql security invoker set search_path = '' as $$
begin
  return query select path from public.gift_uploads where gift_id is null and expires_at<now()-interval '10 minutes'
    order by expires_at limit 25 for update skip locked;
end;
$$;
revoke all on function public.claim_expired_gift_uploads() from public,anon,authenticated;
grant execute on function public.claim_expired_gift_uploads() to service_role;
