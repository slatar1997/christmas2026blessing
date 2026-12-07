import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, ATTACHMENTS_BUCKET } from "@/lib/server/supabase";
import { isGiftPhotoPath, readGiftPhotoPaths } from "@/features/gifts/giftPhotos";
import { LETTER_PRIVATE, LETTER_TOKEN, letterOwner } from "@/lib/server/letterProtection";
import { isLetterRequestKey } from "@/lib/server/letterFields";
import { isGiftOpenable } from "@/lib/server/time";

async function photo(req: NextRequest, head: boolean) {
  const finish = (status: number) => new NextResponse(null, { status, headers: LETTER_PRIVATE });
  const sb = getSupabaseAdmin();
  if (!sb) return finish(503);
  const query = req.nextUrl.searchParams;
  const owner = letterOwner(req,"gift");
  const draft = query.get("draft");
  const ownerView = query.has("owner");
  let path: string | undefined;
  if (draft !== null) {
    const draftPath = query.get("path");
    if (!owner || !isLetterRequestKey(draft) || !isGiftPhotoPath(draftPath)) return finish(404);
    const record = await sb.from("gift_uploads").select("path").eq("path",draftPath).eq("owner_hash",owner).eq("draft_id",draft)
      .is("gift_id",null).eq("ready",true).gt("expires_at",new Date().toISOString()).maybeSingle();
    if (record.error) return finish(503);
    path = record.data?.path;
  } else {
    const token = query.get(ownerView ? "owner" : "gift");
    const slot = query.get("slot");
    if (!token || !LETTER_TOKEN.test(token) || (slot !== "1" && slot !== "2")) return finish(404);
    const record = await sb.from("gifts").select("open_day,photo_path,visibility,draft_owner").eq("share_token",token).is("deleted_at",null).maybeSingle();
    if (record.error) return finish(503);
    const gift = record.data;
    if (!gift) return finish(404);
    const owned = owner !== null && owner === gift.draft_owner;
    if (ownerView ? !owned : (!isGiftOpenable(gift.open_day) || (gift.visibility !== "link" && !owned))) return finish(404);
    path = readGiftPhotoPaths(gift.photo_path)[Number(slot)-1];
  }
  if (!path) return finish(404);
  if (head) {
    const { error } = await sb.storage.from(ATTACHMENTS_BUCKET).info(path);
    return finish(error ? 404 : 204);
  }
  const { data, error } = await sb.storage.from(ATTACHMENTS_BUCKET).createSignedUrl(path, 60);
  return error || !data?.signedUrl ? finish(404) : NextResponse.redirect(data.signedUrl, {
    status: 307, headers: { ...LETTER_PRIVATE, "Referrer-Policy": "no-referrer" },
  });
}

export const GET = (req: NextRequest) => photo(req,false);
export const HEAD = (req: NextRequest) => photo(req,true);
