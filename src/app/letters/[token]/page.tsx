import { ExpiredFestival } from "@/components/ui/FestivalRetention";
import { currentFestivalPhase } from "@/lib/server/festivalAccess";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { LetterReader } from "@/features/letters/LetterReader";
import { getSupabaseAdmin } from "@/lib/server/supabase";

import { LETTER_COLUMNS } from "@/features/letters/letterAppearance";
import { LETTER_TOKEN } from "@/lib/server/letterProtection";
import { letterPhotoLinks } from "@/lib/server/signLetterPhotos";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function LetterTokenPage({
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
        <SiteHeader title="จดหมายซานต้า" />
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-sm text-[var(--muted)]">เปิดจดหมายชั่วคราวไม่ได้ · Letter temporarily unavailable</p>
        </main>
      </div>
    );
  }

  const { data: letter, error } = await supabase
    .from("letters")
    .select(LETTER_COLUMNS)
    .eq("share_token", token)
    .in("visibility", ["link", "public"])
    .is("deleted_at", null)
    .maybeSingle();

  if (error) return <main className="p-6 text-center" role="alert">เปิดจดหมายชั่วคราวไม่ได้ ลองโหลดหน้าอีกครั้ง · Letter temporarily unavailable</main>;
  if (!letter) notFound();

  const photoUrls = letterPhotoLinks("letter", token, letter.photo_path, letter.second_photo_path);

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title="จดหมายซานต้าถึงคุณ" />
      <main className="flex flex-1 items-center px-4 py-8">
        <LetterReader
          paperStyle={letter.paper_style}
          envelopeStyle={letter.envelope_style}
          senderName={letter.sender_name}
          recipientName={letter.recipient_name}
          message={letter.message}
          photoUrls={photoUrls}
          customization={letter.customization}
          sticker={letter.sticker}
          songUrl={letter.song_url}
        />
      </main>
    </div>
  );
}
