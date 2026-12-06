import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { LetterReader } from "@/features/letters/LetterReader";
import { getSupabaseAdmin } from "@/lib/server/supabase";

import { LETTER_COLUMNS } from "@/features/letters/letterAppearance";
import { signLetterPhotos } from "@/lib/server/signLetterPhotos";

export const dynamic = "force-dynamic";

export default async function LetterTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--night)]">
        <SiteHeader title="จดหมายซานต้า" />
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-sm text-[var(--muted)]">ยังไม่ได้เชื่อมต่อ Supabase</p>
        </main>
      </div>
    );
  }

  const { data: letter } = await supabase
    .from("letters")
    .select(LETTER_COLUMNS)
    .eq("share_token", token)
    .neq("visibility", "gift_only")
    .maybeSingle();

  if (!letter) notFound();

  const photoUrls = await signLetterPhotos(supabase, letter.photo_path, letter.second_photo_path);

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
          sticker={letter.sticker}
          songUrl={letter.song_url}
        />
      </main>
    </div>
  );
}
