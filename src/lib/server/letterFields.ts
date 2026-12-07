import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { ENVELOPE_STYLES, LETTER_PHOTO_PATH, LETTER_STICKERS, PAPER_STYLES } from "@/features/letters/letterAppearance";
import { readLetterCustomization } from "@/features/letters/letterCustomization";
import { isLegacyPhotoPath } from "@/features/gifts/giftPhotos";
import { readSongAttachment } from "@/lib/songAttachment";
import { LETTER_PRIVATE } from "./letterProtection";

export function isLetterRequestKey(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
}

export function letterDigest(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

export function readLetterFields(body: Record<string, unknown>, editing = false) {
  const badRequest = (error: string) => NextResponse.json({ error }, { status: 400, headers: LETTER_PRIVATE });
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 1200) return badRequest("ข้อความจดหมายต้องยาว 1–1200 ตัวอักษร · Use 1–1,200 characters");
  const name = (value: unknown) => typeof value === "string" ? value.trim() : "";
  const sender = name(body.senderName);
  const recipient = name(body.recipientName);
  if (sender.length > 40 || recipient.length > 40) return badRequest("ชื่อยาวได้สูงสุด 40 ตัวอักษร · Names are limited to 40 characters");

  const first = name(body.photoPath);
  const second = name(body.secondPhotoPath);
  const validPhoto = (path: string) => !path || LETTER_PHOTO_PATH.test(path) || (editing && isLegacyPhotoPath(path));
  if (!validPhoto(first) || !validPhoto(second) || (first && first === second)) return badRequest("รูปแนบจดหมายไม่ถูกต้อง · Invalid photos");
  const song = readSongAttachment(body.songUrl);
  if (body.songUrl && !song) return badRequest("ใช้ลิงก์วิดีโอ YouTube หรือลิงก์ไฟล์เสียง HTTPS · Use a YouTube video or HTTPS audio link");
  const options = editing ? ["link", "gift_only", "private", "public"] : ["link", "gift_only", "private"];
  const visibility = typeof body.visibility === "string" && options.includes(body.visibility) ? body.visibility : "link";
  if (body.visibility !== undefined && body.visibility !== visibility) return badRequest("ตัวเลือกการเผยแพร่ไม่ถูกต้อง · Invalid visibility");

  return {
    paper_style: PAPER_STYLES.find(style => style.id === body.paperStyle)?.id ?? "cream",
    envelope_style: ENVELOPE_STYLES.find(style => style.id === body.envelopeStyle)?.id ?? "cranberry",
    sender_name: sender || null, recipient_name: recipient || null, message,
    photo_path: first || null, second_photo_path: second || null,
    sticker: LETTER_STICKERS.find(item => item.id === body.sticker)?.id ?? null,
    song_url: song?.value ?? null, visibility,
    customization: readLetterCustomization(body.customization) ?? undefined,
  };
}
