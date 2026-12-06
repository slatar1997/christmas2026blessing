import { NextRequest, NextResponse } from "next/server";
import { isGiftAttachmentToken, type GiftDraftAttachmentsData } from "@/features/gifts/giftDraftData";
import { LETTER_COLUMNS } from "@/features/letters/letterAppearance";
import { signLetterPhotos } from "@/lib/server/signLetterPhotos";
import { getSupabaseAdmin } from "@/lib/server/supabase";

const NO_STORE = { headers: { "Cache-Control": "no-store" } };

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const { letterToken, globeToken } = body ?? {};
  if ((!letterToken && !globeToken) ||
      (letterToken != null && !isGiftAttachmentToken(letterToken)) ||
      (globeToken != null && !isGiftAttachmentToken(globeToken))) {
    return NextResponse.json({ error: "ลิงก์ของแนบไม่ถูกต้อง" }, { ...NO_STORE, status: 400 });
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "ยังเปิดตัวอย่างของแนบไม่ได้" }, { ...NO_STORE, status: 503 });

  // The maker supplies the original attachment tokens, never a saved gift's token or lock state.
  const [letterResult, globeResult] = await Promise.all([
    letterToken ? supabase.from("letters").select(LETTER_COLUMNS).eq("share_token", letterToken).maybeSingle() : null,
    globeToken ? supabase.from("globes").select("base_style,objects_json,message").eq("share_token", globeToken).maybeSingle() : null,
  ]);
  if (letterResult?.error || globeResult?.error) {
    return NextResponse.json({ error: "โหลดของแนบไม่สำเร็จ" }, { ...NO_STORE, status: 503 });
  }
  const letter = letterResult?.data;
  const globe = globeResult?.data;
  return NextResponse.json<GiftDraftAttachmentsData>({
    letter: letter ? {
      paperStyle: letter.paper_style, envelopeStyle: letter.envelope_style,
      senderName: letter.sender_name, recipientName: letter.recipient_name, message: letter.message,
      photoUrls: await signLetterPhotos(supabase, letter.photo_path, letter.second_photo_path),
      sticker: letter.sticker, songUrl: letter.song_url,
    } : null,
    globe: globe ? { baseStyle: globe.base_style === "wood" || globe.base_style === "gold" ? globe.base_style : "bronze", objects: globe.objects_json, message: globe.message } : null,
  }, NO_STORE);
}
