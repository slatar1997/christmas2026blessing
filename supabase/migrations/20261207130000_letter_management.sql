alter table public.letters
  add column deleted_at timestamptz,
  drop constraint letters_visibility_check,
  add constraint letters_visibility_check check (visibility in ('private', 'link', 'gift_only', 'public'));
create index letters_owner_active_idx on public.letters (draft_owner, created_at desc, id desc)
  where draft_owner is not null and deleted_at is null;

create table public.letter_management_requests (
  owner_hash text not null,
  request_id uuid not null,
  digest text not null,
  created_at timestamptz not null default now(),
  primary key (owner_hash, request_id)
);
create index letter_management_requests_expiry_idx on public.letter_management_requests (created_at);
alter table public.letter_management_requests enable row level security;
revoke all on public.letter_management_requests from public, anon, authenticated;
grant select, insert, delete on public.letter_management_requests to service_role;

create function public.manage_owned_letter(p_actor text, p_owner text, p_token text, p_key uuid, p_digest text, p_action text, p_data jsonb)
returns text language plpgsql set search_path = '' as $$
declare
  letter public.letters%rowtype;
  previous_digest text;
  retained_paths text[];
  new_paths text[];
  locked_count integer;
begin
  if p_action not in ('edit', 'delete') or p_owner is null then return 'missing'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_owner || ':' || p_key::text, 402));
  select digest into previous_digest from public.letter_management_requests where owner_hash=p_owner and request_id=p_key;
  if found then
    return case when previous_digest=p_digest then 'saved' else 'conflict' end;
  end if;
  select * into letter from public.letters
    where share_token=p_token and draft_owner=p_owner and deleted_at is null for update;
  if not found then return 'missing'; end if;
  if not public.take_letter_budget(p_actor,'letter') then return 'limited'; end if;
  if p_action='delete' then
    update public.letters set deleted_at=statement_timestamp() where id=letter.id;
  else
    retained_paths := array_remove(array[letter.photo_path, letter.second_photo_path], null);
    new_paths := array(
      select path from unnest(array[p_data->>'photo_path',p_data->>'second_photo_path']) as image(path)
        where path is not null and not (path=any(retained_paths))
    );
    perform 1 from public.letter_uploads where path=any(new_paths) and owner_hash=p_owner
      and letter_id is null and ready and expires_at>clock_timestamp() order by path for update;
    get diagnostics locked_count = row_count;
    if locked_count <> cardinality(new_paths) then return 'attachment'; end if;
    -- Public remains selectable only on records that already used that legacy visibility.
    if p_data->>'visibility'='public' and letter.visibility<>'public' then return 'conflict'; end if;
    update public.letters set
      paper_style=p_data->>'paper_style', envelope_style=p_data->>'envelope_style',
      sender_name=p_data->>'sender_name', recipient_name=p_data->>'recipient_name',
      message=p_data->>'message', photo_path=p_data->>'photo_path', second_photo_path=p_data->>'second_photo_path',
      sticker=p_data->>'sticker', song_url=p_data->>'song_url',
      visibility=p_data->>'visibility', customization=nullif(p_data->'customization','null'::jsonb)
      where id=letter.id;
    update public.letter_uploads set letter_id=letter.id where path=any(new_paths);
    update public.letter_uploads set letter_id=null, expires_at=statement_timestamp()
      where letter_id=letter.id and path is distinct from p_data->>'photo_path'
        and path is distinct from p_data->>'second_photo_path';
  end if;
  insert into public.letter_management_requests (owner_hash,request_id,digest) values(p_owner,p_key,p_digest);
  return 'saved';
end;
$$;

revoke all on function public.manage_owned_letter(text,text,text,uuid,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.manage_owned_letter(text,text,text,uuid,text,text,jsonb) to service_role;

create or replace function public.claim_expired_letter_uploads()
returns setof text language plpgsql set search_path = '' as $$
begin
  delete from public.letter_request_limits where bucket < now() - interval '2 days';
  delete from public.letter_management_requests where created_at < now() - interval '2 days';
  return query select u.path from public.letter_uploads u
    where u.letter_id is null and u.expires_at < now() - interval '10 minutes'
      and not exists(select 1 from public.letters l where l.photo_path=u.path or l.second_photo_path=u.path)
      and not exists(select 1 from public.gifts g where g.photo_path=u.path or strpos(g.photo_path,to_json(u.path)::text)>0)
    order by u.expires_at limit 25 for update of u skip locked;
end;
$$;
