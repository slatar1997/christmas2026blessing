import { ExpiredFestival } from "@/components/ui/FestivalRetention";
import { currentFestivalPhase } from "@/lib/server/festivalAccess";
import { LetterReader } from "@/features/letters/LetterReader";
import { SnowGlobeWorkshop } from "@/features/globes/SnowGlobeWorkshop";
import { readGlobeAppearance } from "@/features/globes/globeLayout";
import Link from "next/link";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { LETTER_TOKEN } from "@/lib/server/letterProtection";
import { notFound } from "next/navigation";
import { SongAttachment } from "@/components/ui/SongAttachment";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getServerClockSnapshot, isGiftOpenable } from "@/lib/server/time";
import { giftPhotoLinks } from "@/lib/server/signGiftPhotos";
import { GiftRecipient } from "@/features/gifts/GiftRecipient";
import { readGiftAppearance } from "@/features/gifts/giftAppearance";

import { LETTER_COLUMNS } from "@/features/letters/letterAppearance";
import { letterPhotoLinks } from "@/lib/server/signLetterPhotos";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function GiftTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  if (currentFestivalPhase() === "expired") return <ExpiredFestival />;
  const { token } = await params;
  if (!LETTER_TOKEN.test(token)) notFound();
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--night)]">
        <SiteHeader title="กล่องของขวัญ" />
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-sm text-[var(--muted)]">ระบบของขวัญไม่พร้อม · Gift service unavailable</p>
        </main>
      </div>
    );
  }

  const { data: gift } = await supabase
    .from("gifts")
    .select(
      "visibility, draft_owner, sender_name, location_id, box_shape, paper_color, ribbon_color, sky_name, wish_text, photo_path, song_url, open_day, letter_id, globe_id"
    )
    .eq("share_token", token)
    .is("deleted_at", null)
    .maybeSingle();

  if (!gift) notFound();
  if (gift.visibility !== "link") {
    const browserCookies = await cookies();
    const secure = process.env.VERCEL === "1";
    const raw = browserCookies.get("__Host-christmas-gift-owner")?.value ??
      (!secure ? browserCookies.get("christmas-gift-owner")?.value : undefined);
    if (!raw || !/^[\w-]{43}$/.test(raw) || createHash("sha256").update(raw).digest("hex") !== gift.draft_owner) notFound();
  }

  const { nowMs } = getServerClockSnapshot();
  const openable = isGiftOpenable(gift.open_day, nowMs);
  const photoUrls = openable ? giftPhotoLinks(token,gift.photo_path) : [];
  const [letterResult, globeResult] = await Promise.all([
    openable && gift.letter_id ? supabase.from("letters").select(LETTER_COLUMNS).eq("id",gift.letter_id).in("visibility", ["link", "public", "gift_only"]).is("deleted_at", null).maybeSingle() : null,
    openable && gift.globe_id ? supabase.from("globes").select("base_style,objects_json,message").eq("id",gift.globe_id).in("visibility", ["link", "gift_only"]).is("deleted_at", null).maybeSingle() : null,
  ]);
  const letter = letterResult?.data;
  const globe = globeResult?.data;
  const letterPhotos = letter ? letterPhotoLinks("gift", token, letter.photo_path, letter.second_photo_path) : [];

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title="กล่องของขวัญถึงคุณ" />
      <main className="mx-auto w-full px-4 py-6">
        <GiftRecipient appearance={readGiftAppearance(gift.box_shape, gift.paper_color, gift.ribbon_color)}
          openable={openable} openDay={gift.open_day} token={token} nowMs={nowMs} photoUrls={photoUrls}
          letter={letter && <LetterReader paperStyle={letter.paper_style} envelopeStyle={letter.envelope_style} senderName={letter.sender_name}
            recipientName={letter.recipient_name} message={letter.message} photoUrls={letterPhotos} customization={letter.customization} sticker={letter.sticker} songUrl={letter.song_url} />}
          globe={globe && <SnowGlobeWorkshop initialBase={globe.base_style} {...readGlobeAppearance(globe.objects_json)}
            initialMessage={globe.message ?? ""} readOnly />}>
          {openable && (
            <div className="space-y-4 [overflow-wrap:anywhere]">
              <p className="text-xs font-semibold text-[var(--action)]">
                ของขวัญคริสต์มาสและปีใหม่ 2027 · Christmas and New Year gift
              </p>
              {gift.sky_name && (
                <h2 className="font-display text-3xl font-bold text-[var(--firework-name)]">
                  {gift.sky_name}
                </h2>
              )}
              {gift.sender_name && <p className="text-sm text-[var(--muted)]">{gift.sender_name}</p>}
              {gift.wish_text && (
                <p className="whitespace-pre-wrap text-base leading-relaxed text-[var(--firework-wish)]">
                  {gift.wish_text}
                </p>
              )}
              {((gift.letter_id && !letter) || (gift.globe_id && !globe)) && <p role="status" className="text-sm text-[var(--muted)]">
                ของแนบบางรายการเปิดไม่ได้ · Some attachments are unavailable
              </p>}
              <SongAttachment source={gift.song_url} />
              <div className="pt-2">
                <Link
                  href="/gifts/new"
                  className="inline-flex min-h-11 items-center rounded-xl bg-[var(--action)] px-5 text-sm font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
                >
                  สร้างกล่องของขวัญส่งต่อ · Create a gift
                </Link>
              </div>
            </div>
          )}
        </GiftRecipient>
      </main>
    </div>
  );
}
