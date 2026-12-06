import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/server/supabase";

import { ENVELOPE_STYLES, LETTER_PHOTO_PATH, LETTER_STICKERS } from "@/features/letters/letterAppearance";
import { readSongAttachment } from "@/lib/songAttachment";
import { isLegacyPhotoPath } from "@/features/gifts/giftPhotos";

export async function POST(req: NextRequest) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "ยังไม่ได้เชื่อมต่อ Supabase (Workflow 3)" },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new TypeError();
  } catch {
    return NextResponse.json({ error: "รูปแบบข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 1200) {
    return NextResponse.json(
      { error: "ข้อความจดหมายต้องยาว 1–1200 ตัวอักษร" },
      { status: 400 }
    );
  }

  const visibility = ["link", "public", "gift_only"].includes(String(body.visibility))
    ? String(body.visibility)
    : "link";

  const firstPhoto = typeof body.photoPath === "string" ? body.photoPath.trim() : "";
  const secondPhoto = typeof body.secondPhotoPath === "string" ? body.secondPhotoPath.trim() : "";
  if ((firstPhoto && !LETTER_PHOTO_PATH.test(firstPhoto) && !isLegacyPhotoPath(firstPhoto)) ||
      (secondPhoto && !LETTER_PHOTO_PATH.test(secondPhoto)) || (firstPhoto && firstPhoto === secondPhoto)) {
    return NextResponse.json({ error: "รูปแนบจดหมายไม่ถูกต้อง" }, { status: 400 });
  }
  const song = readSongAttachment(body.songUrl);
  if (body.songUrl && !song) {
    return NextResponse.json({ error: "ใช้ลิงก์วิดีโอ YouTube หรือลิงก์ไฟล์เสียง HTTPS" }, { status: 400 });
  }
  const sticker = LETTER_STICKERS.find((item) => item.id === body.sticker)?.id ?? null;
  const shareToken = crypto.randomBytes(12).toString("base64url");
  const { data, error } = await supabase
    .from("letters")
    .insert({
      share_token: shareToken,
      paper_style: ["cream", "parchment", "snow"].includes(String(body.paperStyle))
        ? String(body.paperStyle)
        : "cream",
      envelope_style: ENVELOPE_STYLES.find((style) => style.id === body.envelopeStyle)?.id ?? "cranberry",
      sender_name:
        typeof body.senderName === "string"
          ? body.senderName.trim().slice(0, 40) || null
          : null,
      recipient_name:
        typeof body.recipientName === "string"
          ? body.recipientName.trim().slice(0, 40) || null
          : null,
      message,
      photo_path: firstPhoto || null,
      second_photo_path: secondPhoto || null,
      sticker,
      song_url: song?.value ?? null,
      visibility,
    })
    .select("share_token")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "บันทึกจดหมายไม่สำเร็จ" }, { status: 500 });
  }

  return NextResponse.json({ token: data.share_token }, { status: 201 });
}
