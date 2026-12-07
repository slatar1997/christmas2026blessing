alter table public.letters
  add column draft_owner text,
  add column submission_key uuid,
  add column submission_digest text;
create unique index letters_submission_idx on public.letters (draft_owner, submission_key)
  where submission_key is not null;
-- Public letters are served through the server; prevent direct enumeration and path disclosure.
revoke all on public.letters from public, anon, authenticated;

create table public.letter_uploads (
  path text primary key,
  owner_hash text not null,
  expires_at timestamptz not null default (now() + interval '1 day'),
  ready boolean not null default false,
  letter_id uuid references public.letters(id)
);
create index letter_uploads_expiry_idx on public.letter_uploads (expires_at) where letter_id is null;
create table public.letter_request_limits (
  actor text not null,
  kind text not null,
  bucket timestamptz not null,
  used integer not null,
  primary key(actor, kind, bucket)
);
create index letter_request_limits_bucket_idx on public.letter_request_limits(bucket);
alter table public.letter_uploads enable row level security;
alter table public.letter_request_limits enable row level security;
revoke all on public.letter_uploads, public.letter_request_limits from public, anon, authenticated;
grant select, insert, update, delete on public.letter_uploads, public.letter_request_limits to service_role;

create function public.take_letter_budget(p_actor text, p_kind text)
returns boolean language plpgsql set search_path = '' as $$
declare allowed integer;
begin
  if p_kind not in ('letter', 'upload') then return false; end if;
  insert into public.letter_request_limits as limits values
    (p_actor,p_kind,date_trunc('hour', statement_timestamp()),1)
    on conflict (actor,kind,bucket) do update set used=limits.used+1
    where limits.used < case when p_kind='letter' then 12 else 30 end
    returning used into allowed;
  return allowed is not null;
end;
$$;

create function public.save_protected_letter(p_actor text, p_owner text, p_key uuid, p_digest text, p_data jsonb)
returns jsonb language plpgsql set search_path = '' as $$
declare
  found_letter public.letters%rowtype;
  image_paths text[] := array_remove(array[p_data->>'photo_path',p_data->>'second_photo_path'], null);
  bound_count integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_owner || ':' || p_key::text, 401));
  select * into found_letter from public.letters where draft_owner=p_owner and submission_key=p_key;
  if found then
    if found_letter.submission_digest <> p_digest then return jsonb_build_object('status','conflict'); end if;
    return jsonb_build_object('status','saved','token',found_letter.share_token);
  end if;
  if not public.take_letter_budget(p_actor,'letter') then return jsonb_build_object('status','limited'); end if;
  perform 1 from public.letter_uploads
    where path=any(image_paths) and owner_hash=p_owner and letter_id is null and ready
      and expires_at > clock_timestamp()
    order by path for update;
  get diagnostics bound_count = row_count;
  if bound_count <> cardinality(image_paths) then return jsonb_build_object('status','attachment'); end if;

  insert into public.letters(share_token,paper_style,envelope_style,sender_name,recipient_name,message,
      photo_path,second_photo_path,sticker,song_url,visibility,draft_owner,submission_key,submission_digest)
    values(p_data->>'share_token',p_data->>'paper_style',p_data->>'envelope_style',p_data->>'sender_name',
      p_data->>'recipient_name',p_data->>'message',p_data->>'photo_path',p_data->>'second_photo_path',
      p_data->>'sticker',p_data->>'song_url',p_data->>'visibility',p_owner,p_key,p_digest)
    returning * into found_letter;
  update public.letter_uploads set letter_id=found_letter.id where path=any(image_paths);
  return jsonb_build_object('status','saved','token',found_letter.share_token);
end;
$$;

create function public.claim_expired_letter_uploads()
returns setof text language plpgsql set search_path = '' as $$
begin
  delete from public.letter_request_limits where bucket < now() - interval '2 days';
  return query select u.path from public.letter_uploads u
    where u.letter_id is null and u.expires_at < now() - interval '10 minutes'
      and not exists(select 1 from public.letters l where l.photo_path=u.path or l.second_photo_path=u.path)
      and not exists(select 1 from public.gifts g where g.photo_path=u.path or strpos(g.photo_path,to_json(u.path)::text)>0)
    order by u.expires_at limit 25 for update of u skip locked;
end;
$$;

revoke all on function public.take_letter_budget(text,text),
  public.save_protected_letter(text,text,uuid,text,jsonb), public.claim_expired_letter_uploads()
  from public, anon, authenticated;
grant execute on function public.take_letter_budget(text,text),
  public.save_protected_letter(text,text,uuid,text,jsonb), public.claim_expired_letter_uploads() to service_role;

