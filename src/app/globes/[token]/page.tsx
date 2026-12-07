import { ExpiredFestival } from "@/components/ui/FestivalRetention";
import { currentFestivalPhase } from "@/lib/server/festivalAccess";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { SnowGlobeWorkshop } from "@/features/globes/SnowGlobeWorkshop";
import { LETTER_TOKEN } from "@/lib/server/letterProtection";
import { readGlobeAppearance, readGlobeBase } from "@/features/globes/globeLayout";
import { getSupabaseAdmin } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function GlobeTokenPage({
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
        <SiteHeader title="ลูกแก้วหิมะ" />
        <main className="flex flex-1 items-center justify-center p-6">
          <p className="text-sm text-[var(--muted)]">ยังไม่ได้เชื่อมต่อ Supabase</p>
        </main>
      </div>
    );
  }

  const { data: globe } = await supabase
    .from("globes")
    .select("base_style, objects_json, message")
    .eq("share_token", token)
    .eq("visibility", "link")
    .is("deleted_at", null)
    .maybeSingle();

  if (!globe) notFound();

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title="ลูกแก้วหิมะถึงคุณ" />
      <main className="flex flex-1 flex-col">
        <SnowGlobeWorkshop
          initialBase={readGlobeBase(globe.base_style)}
          {...readGlobeAppearance(globe.objects_json)}
          initialMessage={globe.message ?? ""}
          readOnly
        />
        <div className="pb-8 text-center">
          <Link
            href="/globes/new"
            className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--raised)] px-5 text-sm font-semibold text-[var(--text)] hover:border-[var(--action)]"
          >
            สร้างลูกแก้วหิมะ · Create a globe
          </Link>
        </div>
      </main>
    </div>
  );
}
