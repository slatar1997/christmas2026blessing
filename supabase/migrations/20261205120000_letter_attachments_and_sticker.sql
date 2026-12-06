alter table public.letters
  add column if not exists second_photo_path text,
  add column if not exists sticker text,
  add column if not exists song_url text;
