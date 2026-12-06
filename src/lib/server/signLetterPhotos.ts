import type { SupabaseClient } from "@supabase/supabase-js";
import { ATTACHMENTS_BUCKET } from "./supabase";

export async function signLetterPhotos(supabase: SupabaseClient, first: string | null, second: string | null) {
  const paths = [first, second].filter((path): path is string => Boolean(path));
  const photos = await Promise.all(paths.map(async (path) => {
    const { data } = await supabase.storage.from(ATTACHMENTS_BUCKET).createSignedUrl(path, 600);
    return data?.signedUrl;
  }));
  return photos.filter((url): url is string => Boolean(url));
}
