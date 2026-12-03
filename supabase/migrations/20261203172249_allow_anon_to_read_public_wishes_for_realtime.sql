-- Realtime INSERT subscribers may read public wishes under public_read_wishes.
grant select (id, location_id, anchor_index, ornament_type, sender_name, message, is_public, created_at)
  on table public.wishes to anon;
