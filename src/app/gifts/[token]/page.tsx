import { LetterReader } from "@/features/letters/LetterReader";
import { SnowGlobeWorkshop } from "@/features/globes/SnowGlobeWorkshop";
import { readGlobeAppearance } from "@/features/globes/globeLayout";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SongAttachment } from "@/components/ui/SongAttachment";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { isGiftOpenable } from "@/lib/server/time";
import { signGiftPhotos } from "@/lib/server/signGiftPhotos";
import { GiftRecipient } from "@/features/gifts/GiftRecipient";
import { readGiftAppearance } from "@/features/gifts/giftAppearance";

import { LETTER_COLUMNS } from "@/features/letters/letterAppearance";
import { signLetterPhotos } from "@/lib/server/signLetterPhotos";

export const dynamic = "force-dynamic";

export default async function GiftTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--night)]">
        <SiteHeader title="กล่องของขวัญ" />
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-sm text-[var(--muted)]">ยังไม่ได้เชื่อมต่อ Supabase</p>
        </main>
      </div>
    );
  }

  const { data: gift } = await supabase
    .from("gifts")
    .select(
      "location_id, box_shape, paper_color, ribbon_color, sky_name, wish_text, photo_path, song_url, open_day, letter_id, globe_id"
    )
    .eq("share_token", token)
    .maybeSingle();

  if (!gift) notFound();

  const openable = isGiftOpenable(gift.open_day);
  const [photoUrls, letterResult, globeResult] = await Promise.all([
    openable ? signGiftPhotos(supabase, gift.photo_path) : [],
    openable && gift.letter_id ? supabase.from("letters").select(LETTER_COLUMNS).eq("id",gift.letter_id).maybeSingle() : null,
    openable && gift.globe_id ? supabase.from("globes").select("base_style,objects_json,message").eq("id",gift.globe_id).maybeSingle() : null,
  ]);
  const letter = letterResult?.data;
  const globe = globeResult?.data;
  const letterPhotos = letter ? await signLetterPhotos(supabase, letter.photo_path, letter.second_photo_path) : [];

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title="กล่องของขวัญถึงคุณ" />
      <main className="mx-auto w-full px-4 py-6">
        <GiftRecipient appearance={readGiftAppearance(gift.box_shape, gift.paper_color, gift.ribbon_color)}
          openable={openable} openDay={gift.open_day} photoUrls={photoUrls}
          letter={letter && <LetterReader paperStyle={letter.paper_style} envelopeStyle={letter.envelope_style} senderName={letter.sender_name}
            recipientName={letter.recipient_name} message={letter.message} photoUrls={letterPhotos} sticker={letter.sticker} songUrl={letter.song_url} />}
          globe={globe && <SnowGlobeWorkshop initialBase={globe.base_style} {...readGlobeAppearance(globe.objects_json)}
            initialMessage={globe.message ?? ""} readOnly />}>
          {openable && (
            <div className="space-y-4">
              <p className="text-xs font-semibold text-[var(--action)]">
                ✦ ของขวัญคริสต์มาสและปีใหม่ 2027
              </p>
              {gift.sky_name && (
                <h2 className="font-display text-3xl font-bold text-[var(--firework-name)]">
                  {gift.sky_name}
                </h2>
              )}
              {gift.wish_text && (
                <p className="whitespace-pre-wrap text-base leading-relaxed text-[var(--firework-wish)]">
                  {gift.wish_text}
                </p>
              )}
              <SongAttachment source={gift.song_url} />
              <div className="pt-2">
                <Link
                  href="/gifts/new"
                  className="inline-flex min-h-11 items-center rounded-xl bg-[var(--action)] px-5 text-sm font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
                >
                  สร้างกล่องของขวัญส่งต่อ
                </Link>
              </div>
            </div>
          )}
        </GiftRecipient>
      </main>
    </div>
  );
}
