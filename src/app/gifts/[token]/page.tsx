import { LetterReader } from "@/features/letters/LetterReader";
import { SnowGlobeWorkshop } from "@/features/globes/SnowGlobeWorkshop";
import { readGlobeLayout } from "@/features/globes/globeLayout";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { ATTACHMENTS_BUCKET, getSupabaseAdmin } from "@/lib/server/supabase";
import { isGiftOpenable } from "@/lib/server/time";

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
      "location_id, box_shape, paper_color, ribbon_color, sky_name, wish_text, photo_path, open_day, letter_id, globe_id"
    )
    .eq("share_token", token)
    .maybeSingle();

  if (!gift) notFound();

  const openable = isGiftOpenable(gift.open_day);
  let photoUrl: string | null = null;
  if (openable && gift.photo_path) {
    const { data: signed } = await supabase.storage
      .from(ATTACHMENTS_BUCKET)
      .createSignedUrl(gift.photo_path, 600);
    photoUrl = signed?.signedUrl ?? null;
  }

  const [letterResult, globeResult] = await Promise.all([
    openable && gift.letter_id ? supabase.from("letters").select("paper_style,envelope_style,sender_name,recipient_name,message,photo_path").eq("id",gift.letter_id).maybeSingle() : null,
    openable && gift.globe_id ? supabase.from("globes").select("base_style,objects_json,message").eq("id",gift.globe_id).maybeSingle() : null,
  ]);
  const letter = letterResult?.data;
  const globe = globeResult?.data;
  let letterPhoto: string | null = null;
  if (letter?.photo_path) {
    const { data } = await supabase.storage.from(ATTACHMENTS_BUCKET).createSignedUrl(letter.photo_path, 600);
    letterPhoto = data?.signedUrl ?? null;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title="กล่องของขวัญถึงคุณ" />
      <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-8">
        <div className="w-full rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-6 shadow-2xl">
          {!openable ? (
            <div className="space-y-3 text-center">
              <Lock className="mx-auto h-10 w-10 text-[var(--action)]" aria-hidden="true" />
              <h2 className="text-2xl font-bold text-[var(--text)]">
                ยังไม่ถึงวันเปิดของขวัญ
              </h2>
              <p className="text-sm text-[var(--muted)]">
                เปิดได้วันที่ {gift.open_day} ตามเวลาประเทศไทย (Asia/Bangkok)
              </p>
            </div>
          ) : (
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
              {photoUrl && (
                <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--night)]">
                  <Image
                    src={photoUrl}
                    alt="รูปภาพในกล่องของขวัญ"
                    width={0}
                    height={0}
                    unoptimized
                    className="h-auto max-h-96 w-full object-contain"
                  />
                </div>
              )}
              {letter && <LetterReader paperStyle={letter.paper_style} envelopeStyle={letter.envelope_style} senderName={letter.sender_name} recipientName={letter.recipient_name} message={letter.message} photoUrl={letterPhoto} />}
              {globe && <SnowGlobeWorkshop initialBase={globe.base_style} initialObjects={readGlobeLayout(globe.objects_json)} initialMessage={globe.message ?? ""} readOnly />}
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
        </div>
      </main>
    </div>
  );
}
