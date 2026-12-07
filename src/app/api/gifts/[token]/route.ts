import { restrictFestivalContent } from "@/lib/server/festivalAccess";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { isGiftOpenable } from "@/lib/server/time";
import { giftPhotoLinks } from "@/lib/server/signGiftPhotos";

import { LETTER_COLUMNS } from "@/features/letters/letterAppearance";
import { LETTER_TOKEN, letterOwner } from "@/lib/server/letterProtection";
import { letterPhotoLinks } from "@/lib/server/signLetterPhotos";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!LETTER_TOKEN.test(token)) return NextResponse.json({}, { status: 404 });
  const expired = restrictFestivalContent();
  if (expired) return expired;
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "ยังไม่ได้เชื่อมต่อ Supabase (Workflow 3)" },
      { status: 503 }
    );
  }

  const { data: gift, error } = await supabase
    .from("gifts")
    .select(
      "visibility, draft_owner, sender_name, location_id, box_shape, paper_color, ribbon_color, sky_name, wish_text, photo_path, song_url, open_day, letter_id, globe_id"
    )
    .eq("share_token", token)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !gift || (gift.visibility !== "link" && (!gift.draft_owner || gift.draft_owner !== letterOwner(req, "gift")))) {
    return NextResponse.json({ error: "ไม่พบกล่องของขวัญนี้" }, { status: 404 });
  }

  // Server-side date lock: never leak contents or signed URL before open_day
  const nowMs = Date.now();
  const locked = !isGiftOpenable(gift.open_day, nowMs);
  if (req.nextUrl.searchParams.has("status")) {
    return NextResponse.json({ locked, openDay: gift.open_day, nowMs }, { headers: { "Cache-Control": "private, no-store" } });
  }
  if (locked) {
    return NextResponse.json(
      {
        locked: true,
        openDay: gift.open_day,
        locationId: gift.location_id,
        boxShape: gift.box_shape,
        paperColor: gift.paper_color,
        ribbonColor: gift.ribbon_color,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const photoUrls = giftPhotoLinks(token, gift.photo_path);
  const [letterResult, globeResult] = await Promise.all([
    gift.letter_id ? supabase.from("letters").select(LETTER_COLUMNS).eq("id",gift.letter_id).in("visibility", ["link", "public", "gift_only"]).is("deleted_at", null).maybeSingle() : null,
    gift.globe_id ? supabase.from("globes").select("base_style,objects_json,message").eq("id",gift.globe_id).in("visibility", ["link", "gift_only"]).is("deleted_at", null).maybeSingle() : null,
  ]);
  const letter = letterResult?.data;
  const globe = globeResult?.data;
  const letterPhotos = letter ? letterPhotoLinks("gift", token, letter.photo_path, letter.second_photo_path) : [];

  return NextResponse.json(
    {
      locked: false,
      openDay: gift.open_day,
      locationId: gift.location_id,
      boxShape: gift.box_shape,
      paperColor: gift.paper_color,
      ribbonColor: gift.ribbon_color,
      senderName: gift.sender_name,
      skyName: gift.sky_name,
      wishText: gift.wish_text,
      photoUrl: photoUrls[0] ?? null,
      photoUrls,
      songUrl: gift.song_url,
      letter: letter ? { message: letter.message, senderName: letter.sender_name, recipientName: letter.recipient_name, paperStyle: letter.paper_style, envelopeStyle: letter.envelope_style, photoUrl: letterPhotos[0] ?? null, photoUrls: letterPhotos, customization: letter.customization, sticker: letter.sticker, songUrl: letter.song_url } : null,
      globe: globe ?? null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
