alter table public.globes
  add column draft_owner text,
  add column deleted_at timestamptz,
  drop constraint globes_visibility_check,
  add constraint globes_visibility_check check (visibility in ('private', 'link', 'gift_only'));

create index globes_owner_active_idx on public.globes (draft_owner, created_at desc, id desc)
  where draft_owner is not null and deleted_at is null;
revoke all on public.globes from public, anon, authenticated;

create table public.snow_globe_requests (
  owner_hash text not null,
  request_id uuid not null,
  actor text not null,
  digest text not null,
  token text not null,
  created_at timestamptz not null default now(),
  primary key (owner_hash, request_id)
);

create index snow_globe_requests_actor_time_idx on public.snow_globe_requests (actor, created_at);
alter table public.snow_globe_requests enable row level security;
revoke all on public.snow_globe_requests from public, anon, authenticated;
grant select, insert, delete on public.snow_globe_requests to service_role;

create function public.write_snow_globe(p_actor text, p_owner text, p_key uuid, p_digest text, p_action text, p_token text, p_data jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  previous public.snow_globe_requests%rowtype;
  globe_id uuid;
begin
  if p_action not in ('create', 'edit', 'delete') or p_owner is null then
    return jsonb_build_object('status', 'missing');
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_owner || ':' || p_key::text, 603));
  select * into previous from public.snow_globe_requests where owner_hash=p_owner and request_id=p_key;
  if found then
    if previous.digest<>p_digest then return jsonb_build_object('status', 'conflict'); end if;
    return jsonb_build_object('status', 'saved', 'token', previous.token);
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_actor, 604));
  delete from public.snow_globe_requests where actor=p_actor and created_at<now()-interval '14 days';
  if (select count(*) from public.snow_globe_requests where actor=p_actor and created_at>now()-interval '1 hour')>=24 then
    return jsonb_build_object('status', 'limited');
  end if;

  if p_action='create' then
    insert into public.globes (share_token, draft_owner, base_style, objects_json, message, visibility)
      values(p_token, p_owner, p_data->>'base', p_data->'appearance', p_data->>'engraving', p_data->>'visibility');
  else
    select id into globe_id from public.globes
      where share_token=p_token and draft_owner=p_owner and deleted_at is null for update;
    if not found then return jsonb_build_object('status', 'missing'); end if;
    if p_action='delete' then
      update public.globes set deleted_at=statement_timestamp() where id=globe_id;
    else
      update public.globes set base_style=p_data->>'base', objects_json=p_data->'appearance',
        message=p_data->>'engraving', visibility=p_data->>'visibility' where id=globe_id;
    end if;
  end if;

  insert into public.snow_globe_requests(owner_hash,request_id,actor,digest,token)
    values(p_owner,p_key,p_actor,p_digest,p_token);
  return jsonb_build_object('status', 'saved', 'token', p_token);
end;
$$;

revoke all on function public.write_snow_globe(text,text,uuid,text,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.write_snow_globe(text,text,uuid,text,text,text,jsonb) to service_role;
