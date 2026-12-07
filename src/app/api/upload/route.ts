import { restrictFestivalContent } from "@/lib/server/festivalAccess";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ATTACHMENTS_BUCKET, getSupabaseAdmin } from "@/lib/server/supabase";
import { GIFT_PHOTO_BYTES } from "@/features/gifts/giftPhotos";

import { LETTER_PHOTO_BYTES } from "@/features/letters/letterAppearance";

import { boundedBody, bodyError, establishLetterOwner, isForeignWrite, LETTER_PRIVATE, letterOwner, matchesImageType } from "@/lib/server/letterProtection";
import { isLetterRequestKey } from "@/lib/server/letterFields";
import { giftImageDimensions } from "@/lib/server/giftImageDimensions";
import { wishActor } from "@/lib/server/wishProtection";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_BYTES = Math.max(GIFT_PHOTO_BYTES, LETTER_PHOTO_BYTES);

export async function POST(req: NextRequest) {
  const expired = restrictFestivalContent("write");
  if (expired) return expired;
  if (isForeignWrite(req)) return NextResponse.json({}, { status: 403 });
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "ยังไม่ได้เชื่อมต่อ Supabase Storage (Workflow 3)" },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await (await boundedBody(req, MAX_BYTES + 65536)).formData();
  } catch (error) {
    return bodyError(error);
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
  if (!giftPhoto && !letterPhoto) return NextResponse.json({ error: "ประเภทไฟล์แนบไม่ถูกต้อง" }, { status: 400 });
  if (file.size > (giftPhoto ? GIFT_PHOTO_BYTES : LETTER_PHOTO_BYTES)) {
    return NextResponse.json(
      { error: `รูปใหญ่เกินขนาดที่กำหนด (ไม่เกิน 1 MB)` },
      { status: 400 }
    );
  }

  const owner = letterOwner(req, giftPhoto ? "gift" : "letter");
  const draftId = formData.get("draft");
  const uploadKey = formData.get("uploadKey");
  if (uploadKey !== null && !isLetterRequestKey(uploadKey)) {
    return NextResponse.json({ error: "คำขออัปโหลดไม่ถูกต้อง · Invalid upload request" }, { status: 400, headers: LETTER_PRIVATE });
  }
  if (giftPhoto && !isLetterRequestKey(draftId)) return NextResponse.json({ error: "แบบร่างไม่ถูกต้อง · Invalid draft" }, { status: 400 });
  if (!owner) return establishLetterOwner(req, giftPhoto ? "gift" : "letter");
  const buffer = Buffer.from(await file.arrayBuffer());

  if (!matchesImageType(buffer, file.type)) return NextResponse.json({ error: "เนื้อไฟล์รูปภาพไม่ถูกต้อง · Invalid image" }, { status: 400 });
  {
    const dimensions = giftImageDimensions(buffer, file.type);
    if (!dimensions || dimensions.some(side => side < 1 || side > 4096) || dimensions[0] * dimensions[1] > 8_388_608) {
      return NextResponse.json({ error: "ขนาดพิกเซลไม่ถูกต้อง · Invalid image dimensions" }, { status: 400 });
    }
  }
  const uploads = giftPhoto ? "gift_uploads" : "letter_uploads";
  const digest = uploadKey ? crypto.createHash("sha256").update(file.type).update(buffer).digest("hex") : null;
  const unavailable = () => NextResponse.json({ error: "ระบบอัปโหลดไม่พร้อม · Upload unavailable" }, { status: 503, headers: LETTER_PRIVATE });
  const saved = (path: string) => NextResponse.json({ path }, { status: 201, headers: LETTER_PRIVATE });
  const conflict = () => NextResponse.json({ error: "คำขออัปโหลดซ้ำมีข้อมูลต่างกันหรือหมดอายุ · Upload conflict" }, { status: 409, headers: LETTER_PRIVATE });
  const lookup = () => {
    const query = supabase.from(uploads).select("path,content_hash,ready,expires_at")
      .eq("owner_hash", owner).eq("upload_key", uploadKey);
    return (giftPhoto ? query.eq("draft_id", draftId) : query).maybeSingle();
  };

  let path = `${giftPhoto ? "gifts" : "letters"}/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
  let existing = uploadKey ? await lookup() : null;
  if (existing?.error) return unavailable();
  if (!existing?.data) {
    const now = restrictFestivalContent("write");
    if (now) return now;
    const budget = await supabase.rpc("take_letter_budget", { p_actor: wishActor(req.headers), p_kind: "upload" });
    if (budget.error) return unavailable();
    if (!budget.data) return NextResponse.json({ error: "อัปโหลดถี่เกินไป · Too many uploads" }, {
      status: 429, headers: { ...LETTER_PRIVATE, "Retry-After": String(3600 - Math.floor(Date.now() / 1000) % 3600) },
    });
    const reserved = await supabase.from(uploads).insert({
      path, owner_hash: owner, ...(giftPhoto && { draft_id: draftId }),
      ...(uploadKey && { upload_key: uploadKey, content_hash: digest }),
    });
    if (reserved.error) {
      if (!uploadKey || reserved.error.code !== "23505") return unavailable();
      existing = await lookup();
      if (existing.error || !existing.data) return unavailable();
    }
  }
  if (existing?.data) {
    if (existing.data.content_hash !== digest || Date.parse(existing.data.expires_at) <= Date.now()) return conflict();
    path = existing.data.path;
    if (existing.data.ready) return restrictFestivalContent("write") ?? saved(path);
  }

  const restricted = restrictFestivalContent("write");
  if (restricted) return restricted;
  const storage = supabase.storage.from(ATTACHMENTS_BUCKET);
  const { error } = await storage.upload(path, buffer, { contentType: file.type, upsert: false });
  if (error) {
    const status = "statusCode" in error ? Number(error.statusCode) : NaN;
    if (!uploadKey || (status !== 409 && status !== 400) || (await storage.info(path)).error) return unavailable();
  }

  const marked = await supabase.from(uploads).update({ ready: true }).eq("path", path).eq("owner_hash", owner);
  if (marked.error) return unavailable();
  return restrictFestivalContent("write") ?? saved(path);
}
