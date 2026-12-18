import { currentFestivalPhase } from "@/lib/server/festivalAccess";
import { unstable_cache } from "next/cache";
import { Gift, Mail, Snowflake, TreePine } from "lucide-react";
import { getSupabaseAdmin } from "@/lib/server/supabase";

const counters = [
  { table: "wishes", label: "ประดับต้นไม้", unit: "ครั้ง", Icon: TreePine },
  { table: "letters", label: "จดหมายซานต้า", unit: "ฉบับ", Icon: Mail },
  { table: "globes", label: "ลูกแก้วหิมะ", unit: "ลูก", Icon: Snowflake },
  { table: "gifts", label: "กล่องของขวัญ", unit: "กล่อง", Icon: Gift },
] as const;

async function readCount(table: typeof counters[number]["table"]) {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Festival counters unavailable");

  const query = supabase.from(table).select("id", { count: "exact", head: true });
  if (table === "wishes") query.eq("is_public", true);
  const { count, error } = await query.abortSignal(AbortSignal.timeout(3500));
  if (error || count === null) throw new Error("Festival count unavailable");
  return count;
}

const readCachedCount = unstable_cache(readCount, ["festival-activity-count"], { revalidate: 60 });

const formatCount = new Intl.NumberFormat("th-TH");

export function FestivalCounters({ counts }: { counts?: (number | null)[] }) {
  return (
    <section aria-label="ยอดกิจกรรมสะสม" aria-busy={!counts}>
      <h2 className="mb-2 text-sm font-semibold text-[var(--text)]">ยอดกิจกรรมสะสม</h2>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {counters.map(({ label, unit, Icon }, index) => {
          const count = counts?.[index];
          return (
            <div key={label} className="min-w-0 border-t border-[var(--line)] px-1 py-3">
              <dt className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <Icon aria-hidden="true" className="size-4 shrink-0 text-[var(--action)]" />
                {label}
              </dt>
              <dd className="ps-6 font-countdown text-lg font-semibold tabular-nums text-[var(--text)]">
                  {typeof count === "number" ? <>{formatCount.format(count)} <span className="text-xs font-normal">{unit}</span></> : counts ? <span aria-label="ยังโหลดข้อมูลไม่ได้">—</span> : <span className="festival-skeleton" aria-label="กำลังโหลด" />}
                </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

export async function FestivalCountersWithData() {
  if (currentFestivalPhase() === "expired") return null;
  const results = await Promise.allSettled(counters.map(({ table }) => readCachedCount(table)));
  return <FestivalCounters counts={results.map((result) => result.status === "fulfilled" ? result.value : null)} />;
}