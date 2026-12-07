import { readGiftPhotoPaths } from "@/features/gifts/giftPhotos";

export function giftPhotoLinks(token: string, value: string | null) {
  return readGiftPhotoPaths(value).map((_, index) => "/api/gifts/photo?" +
    new URLSearchParams({ gift: token, slot: String(index + 1) }));
}
