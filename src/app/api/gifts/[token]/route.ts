import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { isGiftOpenable } from "@/lib/server/time";
import { signGiftPhotos } from "@/lib/server/signGiftPhotos";

import { LETTER_COLUMNS } from "@/features/letters/letterAppearance";
import { signLetterPhotos } from "@/lib/server/signLetterPhotos";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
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
      "location_id, box_shape, paper_color, ribbon_color, sky_name, wish_text, photo_path, song_url, open_day, letter_id, globe_id"
    )
    .eq("share_token", token)
    .maybeSingle();

  if (error || !gift) {
    return NextResponse.json({ error: "ไม่พบกล่องของขวัญนี้" }, { status: 404 });
  }

  // Server-side date lock: never leak contents or signed URL before open_day
  if (!isGiftOpenable(gift.open_day)) {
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

  const [photoUrls, letterResult, globeResult] = await Promise.all([
    signGiftPhotos(supabase, gift.photo_path),
    true && gift.letter_id ? supabase.from("letters").select(LETTER_COLUMNS).eq("id",gift.letter_id).maybeSingle() : null,
    true && gift.globe_id ? supabase.from("globes").select("base_style,objects_json,message").eq("id",gift.globe_id).maybeSingle() : null,
  ]);
  const letter = letterResult?.data;
  const globe = globeResult?.data;
  const letterPhotos = letter ? await signLetterPhotos(supabase, letter.photo_path, letter.second_photo_path) : [];

  return NextResponse.json(
    {
      locked: false,
      openDay: gift.open_day,
      locationId: gift.location_id,
      boxShape: gift.box_shape,
      paperColor: gift.paper_color,
      ribbonColor: gift.ribbon_color,
      skyName: gift.sky_name,
      wishText: gift.wish_text,
      photoUrl: photoUrls[0] ?? null,
      photoUrls,
      songUrl: gift.song_url,
      letter: letter ? { message: letter.message, senderName: letter.sender_name, recipientName: letter.recipient_name, paperStyle: letter.paper_style, envelopeStyle: letter.envelope_style, photoUrl: letterPhotos[0] ?? null, photoUrls: letterPhotos, sticker: letter.sticker, songUrl: letter.song_url } : null,
      globe: globe ?? null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
