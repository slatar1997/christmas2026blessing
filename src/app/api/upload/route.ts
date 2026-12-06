import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ATTACHMENTS_BUCKET, getSupabaseAdmin } from "@/lib/server/supabase";
import { GIFT_PHOTO_BYTES } from "@/features/gifts/giftPhotos";

import { LETTER_PHOTO_BYTES } from "@/features/letters/letterAppearance";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "ยังไม่ได้เชื่อมต่อ Supabase Storage (Workflow 3)" },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "ข้อมูลอัปโหลดไม่ถูกต้อง" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "ไม่พบไฟล์รูปภาพ" }, { status: 400 });
  }

  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: "รองรับเฉพาะไฟล์รูปภาพ JPEG, PNG หรือ WebP" },
      { status: 400 }
    );
  }
  const purpose = formData.get("purpose");
  const giftPhoto = purpose === "gift";
  const letterPhoto = purpose === "letter";
  if (file.size > (giftPhoto ? GIFT_PHOTO_BYTES : letterPhoto ? LETTER_PHOTO_BYTES : MAX_BYTES)) {
    return NextResponse.json(
      { error: `รูปใหญ่เกินขนาดที่กำหนด (ไม่เกิน ${giftPhoto || letterPhoto ? 1 : 5} MB)` },
      { status: 400 }
    );
  }

  const path = `${giftPhoto ? "gifts/" : letterPhoto ? "letters/" : ""}${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await supabase.storage
    .from(ATTACHMENTS_BUCKET)
    .upload(path, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    return NextResponse.json({ error: "อัปโหลดรูปไม่สำเร็จ" }, { status: 500 });
  }

  return NextResponse.json({ path }, { status: 201 });
}
