import { restrictFestivalContent } from "@/lib/server/festivalAccess";
import { NextRequest, NextResponse } from "next/server";
import { ATTACHMENTS_BUCKET, getSupabaseAdmin } from "@/lib/server/supabase";
import { allowsLetterAttachment, LETTER_PRIVATE, LETTER_TOKEN, letterOwner } from "@/lib/server/letterProtection";
import { LETTER_PHOTO_PATH } from "@/features/letters/letterAppearance";
import { isLegacyPhotoPath } from "@/features/gifts/giftPhotos";
import { isGiftOpenable } from "@/lib/server/time";

async function getPhoto(req: NextRequest, metadataOnly: boolean) {
  const reply = (status: number) => new NextResponse(null, { status, headers: LETTER_PRIVATE });
  if (restrictFestivalContent()) return reply(410);
  const sb = getSupabaseAdmin();
  if (!sb) return reply(503);
  const q = req.nextUrl.searchParams;
  const draft = q.get("draft");
  let path: string | null = null;
  if (draft !== null) {
    const owner = letterOwner(req);
    if (!owner || !LETTER_PHOTO_PATH.test(draft)) return reply(404);
    const { data, error } = await sb.from("letter_uploads").select("path").eq("path", draft)
      .eq("owner_hash", owner).eq("ready", true)
      .gt("expires_at", new Date().toISOString()).maybeSingle();
    if (error) return reply(503);
    path = data?.path ?? null;
  } else {
    const scopes = ["letter", "gift", "preview", "owner"].filter(scope => q.has(scope));
    if (scopes.length !== 1) return reply(404);
    const scope = scopes[0];
    const token = q.get(scope);
    const slot = q.get("slot");
    if (!token || !LETTER_TOKEN.test(token) || (slot !== "1" && slot !== "2")) return reply(404);
    let query = sb.from("letters").select("photo_path,second_photo_path,visibility,draft_owner").is("deleted_at", null);
    if (scope === "gift") {
      const gift = await sb.from("gifts").select("letter_id,open_day,visibility,draft_owner").eq("share_token", token).is("deleted_at",null).maybeSingle();
      if (gift.error) return reply(503);
      if (!gift.data?.letter_id || !isGiftOpenable(gift.data.open_day) ||
        (gift.data.visibility !== "link" && (!gift.data.draft_owner || gift.data.draft_owner !== letterOwner(req,"gift")))) return reply(404);
      query = query.eq("id", gift.data.letter_id).in("visibility", ["link", "public", "gift_only"]);
    } else {
      query = query.eq("share_token", token);
      if (scope === "letter") query = query.in("visibility", ["link", "public"]);
      if (scope === "owner") {
        const owner = letterOwner(req);
        if (!owner) return reply(404);
        query = query.eq("draft_owner", owner);
      }
    }
    const { data, error } = await query.maybeSingle();
    if (error) return reply(503);
    if (scope === "preview" && (!data || !allowsLetterAttachment(data, letterOwner(req)))) return reply(404);
    path = (slot === "1" ? data?.photo_path : data?.second_photo_path) ?? null;
  }

  if (!path || (!LETTER_PHOTO_PATH.test(path) && !isLegacyPhotoPath(path))) return reply(404);
  if (metadataOnly) {
    const { error } = await sb.storage.from(ATTACHMENTS_BUCKET).info(path);
    return reply(error ? 404 : 204);
  }
  const { data, error } = await sb.storage.from(ATTACHMENTS_BUCKET).download(path);
  if (restrictFestivalContent()) return reply(410);
  if (error || !data || data.size > 5 * 1024 * 1024) return reply(404);
  const type = path.endsWith(".webp") ? "image/webp" : path.endsWith(".png") ? "image/png" : "image/jpeg";
  return new NextResponse(data, {
    headers: { ...LETTER_PRIVATE, "Content-Type": type, "X-Content-Type-Options": "nosniff" },
  });
}

export const GET = (req: NextRequest) => getPhoto(req, false);
export const HEAD = (req: NextRequest) => getPhoto(req, true);

