import { wishActor } from "@/lib/server/wishProtection";
import { restrictFestivalContent } from "@/lib/server/festivalAccess";
import { NextRequest, NextResponse } from "next/server";
import { isGiftAttachmentToken, type GiftDraftAttachmentsData } from "@/features/gifts/giftDraftData";
import { LETTER_COLUMNS } from "@/features/letters/letterAppearance";
import { letterPhotoLinks } from "@/lib/server/signLetterPhotos";
import { getSupabaseAdmin } from "@/lib/server/supabase";

import { allowsLetterAttachment, boundedBody, bodyError, isForeignWrite, letterOwner } from "@/lib/server/letterProtection";

const NO_STORE = { headers: { "Cache-Control": "no-store" } };

export async function POST(request: NextRequest) {
  const expired = restrictFestivalContent("write");
  if (expired) return expired;
  if (isForeignWrite(request)) return NextResponse.json({}, { ...NO_STORE, status: 403 });
  let body;
  try { body = await (await boundedBody(request, 2048)).json(); } catch (error) { return bodyError(error); }
  const { letterToken, globeToken } = body ?? {};
  if ((!letterToken && !globeToken) ||
      (letterToken != null && !isGiftAttachmentToken(letterToken)) ||
      (globeToken != null && !isGiftAttachmentToken(globeToken))) {
    return NextResponse.json({ error: "ลิงก์ของแนบไม่ถูกต้อง" }, { ...NO_STORE, status: 400 });
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "ยังเปิดตัวอย่างของแนบไม่ได้" }, { ...NO_STORE, status: 503 });

  const budget = await supabase.rpc("take_letter_budget", { p_actor: wishActor(request.headers), p_kind: "preview" });
  if (budget.error) return NextResponse.json({ error: "ระบบพรีวิวไม่พร้อม · Preview unavailable" }, { ...NO_STORE, status: 503 });
  if (!budget.data) return NextResponse.json({ error: "เปิดพรีวิวถี่เกินไป · Too many previews" }, {
    status: 429, headers: { ...NO_STORE.headers, "Retry-After": String(3600 - Math.floor(Date.now() / 1000) % 3600) },
  });

  // The maker supplies the original attachment tokens, never a saved gift's token or lock state.
  const [letterResult, globeResult] = await Promise.all([
    letterToken ? supabase.from("letters").select(LETTER_COLUMNS + ",visibility,draft_owner").eq("share_token", letterToken).is("deleted_at", null).maybeSingle() : null,
    globeToken ? supabase.from("globes").select("base_style,objects_json,message,visibility,draft_owner").eq("share_token", globeToken).is("deleted_at", null).maybeSingle() : null,
  ]);
  if (letterResult?.error || globeResult?.error) {
    return NextResponse.json({ error: "โหลดของแนบไม่สำเร็จ" }, { ...NO_STORE, status: 503 });
  }
  const row = letterResult?.data as (Record<string, string | null> | null | undefined);
  if (letterToken && (!row || !allowsLetterAttachment(row, letterOwner(request)))) {
    return NextResponse.json({ error: "เปิดตัวอย่างจดหมายนี้ไม่ได้" }, { ...NO_STORE, status: 404 });
  }
  const letter = row as (Record<string, string> | null | undefined);
  const globe = globeResult?.data;
  if (globeToken && (!globe || !allowsLetterAttachment(globe, letterOwner(request, "globe")))) {
    return NextResponse.json({ error: "เปิดตัวอย่างลูกแก้วนี้ไม่ได้" }, { ...NO_STORE, status: 404 });
  }
  return NextResponse.json<GiftDraftAttachmentsData>({
    letter: letter ? {
      paperStyle: letter.paper_style, envelopeStyle: letter.envelope_style,
      senderName: letter.sender_name, recipientName: letter.recipient_name, message: letter.message,
      photoUrls: letterPhotoLinks("preview", letterToken, letter.photo_path, letter.second_photo_path),
      customization: letter.customization, sticker: letter.sticker, songUrl: letter.song_url,
    } : null,
    globe: globe ? { baseStyle: globe.base_style === "wood" || globe.base_style === "gold" ? globe.base_style : "bronze", objects: globe.objects_json, message: globe.message } : null,
  }, NO_STORE);
}
