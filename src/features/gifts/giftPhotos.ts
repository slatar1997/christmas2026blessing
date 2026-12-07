export const GIFT_PHOTO_BYTES = 1024 * 1024;
export const GIFT_PHOTO_LIMIT = 2;

const uploadPath = /^gifts\/\d{4}-\d{2}-\d{2}\/[a-f0-9-]{36}\.(?:jpg|png|webp)$/;
const legacyPath = /^\d{4}-\d{2}-\d{2}\/[a-f0-9-]{36}\.(?:jpg|png|webp)$/;

export function isGiftPhotoPath(value: unknown): value is string {
  return typeof value === "string" && uploadPath.test(value);
}

export function isLegacyPhotoPath(value: unknown): value is string {
  return typeof value === "string" && legacyPath.test(value);
}

export function readGiftPhotoPaths(value: string | null): string[] {
  if (!value) return [];
  if (isLegacyPhotoPath(value) || isGiftPhotoPath(value)) return [value];
  try {
    const paths: unknown = JSON.parse(value);
    return Array.isArray(paths)
      ? paths.filter((path) => isGiftPhotoPath(path) || isLegacyPhotoPath(path)).slice(0, GIFT_PHOTO_LIMIT)
      : [];
  } catch {
    return [];
  }
}
