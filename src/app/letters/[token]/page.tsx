import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { LetterReader } from "@/features/letters/LetterReader";
import { ATTACHMENTS_BUCKET, getSupabaseAdmin } from "@/lib/server/supabase";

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
    .select(
      "paper_style, envelope_style, sender_name, recipient_name, message, photo_path"
    )
    .eq("share_token", token)
    .neq("visibility", "gift_only")
    .maybeSingle();

  if (!letter) notFound();

  let photoUrl: string | null = null;
  if (letter.photo_path) {
    const { data: signed } = await supabase.storage
      .from(ATTACHMENTS_BUCKET)
      .createSignedUrl(letter.photo_path, 600);
    photoUrl = signed?.signedUrl ?? null;
  }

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
          photoUrl={photoUrl}
        />
      </main>
    </div>
  );
}
