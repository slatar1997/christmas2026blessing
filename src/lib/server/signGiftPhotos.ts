import type { SupabaseClient } from "@supabase/supabase-js";
import { readGiftPhotoPaths } from "@/features/gifts/giftPhotos";
import { ATTACHMENTS_BUCKET } from "./supabase";

export async function signGiftPhotos(supabase: SupabaseClient, value: string | null): Promise<string[]> {
  const photos = await Promise.all(readGiftPhotoPaths(value).map(async (path) => {
    const { data } = await supabase.storage.from(ATTACHMENTS_BUCKET).createSignedUrl(path, 600);
    return data?.signedUrl;
  }));
  return photos.filter((photo): photo is string => Boolean(photo));
}
