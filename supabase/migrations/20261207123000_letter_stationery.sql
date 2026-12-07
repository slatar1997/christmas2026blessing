alter table public.letters
  add column customization jsonb
  check (customization is null or (jsonb_typeof(customization) = 'object' and octet_length(customization::text) <= 4096));

create or replace function public.save_protected_letter(p_actor text, p_owner text, p_key uuid, p_digest text, p_data jsonb)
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
      photo_path,second_photo_path,sticker,song_url,visibility,draft_owner,submission_key,submission_digest,customization)
    values(p_data->>'share_token',p_data->>'paper_style',p_data->>'envelope_style',p_data->>'sender_name',
      p_data->>'recipient_name',p_data->>'message',p_data->>'photo_path',p_data->>'second_photo_path',
      p_data->>'sticker',p_data->>'song_url',p_data->>'visibility',p_owner,p_key,p_digest,nullif(p_data->'customization','null'::jsonb))
    returning * into found_letter;
  update public.letter_uploads set letter_id=found_letter.id where path=any(image_paths);
  return jsonb_build_object('status','saved','token',found_letter.share_token);
end;
$$;

