import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { SnowGlobeWorkshop } from "@/features/globes/SnowGlobeWorkshop";
import { getSupabaseAdmin } from "@/lib/server/supabase";

export const dynamic = "force-dynamic";

export default async function GlobeTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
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
    .maybeSingle();

  if (!globe) notFound();

  const firstObj =
    Array.isArray(globe.objects_json) && globe.objects_json[0]?.id
      ? String(globe.objects_json[0].id)
      : "tree";

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title="ลูกแก้วหิมะถึงคุณ" />
      <main className="flex flex-1 flex-col">
        <SnowGlobeWorkshop
          initialBase={globe.base_style as "bronze" | "wood" | "gold"}
          initialObject={firstObj as "tree" | "cabin" | "reindeer" | "watarun"}
          initialMessage={globe.message ?? "Merry Christmas 2026"}
          readOnly
        />
        <div className="pb-8 text-center">
          <Link
            href="/globes/new"
            className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--raised)] px-5 text-sm font-semibold text-[var(--text)] hover:border-[var(--action)]"
          >
            สร้างลูกแก้วหิมะของคุณเอง
          </Link>
        </div>
      </main>
    </div>
  );
}
