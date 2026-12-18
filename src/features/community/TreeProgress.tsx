
import { Sparkles } from "lucide-react";
import { TREE_GROWTH_STAGES, type TreeGrowth } from "./wishes";

export function TreeProgress({ growth, lockedOccupied }: { growth: TreeGrowth; lockedOccupied: number }) {
  const { level, capacity, maxCapacity, totalHangs, occupiedAnchors, remainingWishes, nextThreshold, additionalAnchors, progress } = growth;
  return <section aria-label="ความคืบหน้าต้นไม้ · Tree progress" data-growth-panel
    data-tree-level={level} data-tree-capacity={capacity} data-public-wish-count={totalHangs} data-occupied-branches={occupiedAnchors}
    className="mb-3 min-w-0 [overflow-wrap:anywhere] space-y-2 rounded-xl border border-[var(--border)] bg-[var(--raised)]/90 p-3 text-xs">
    <h3 className="flex items-center gap-1.5 font-bold text-[var(--action)]">
      <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
      ระดับ {level}/6 <span lang="en">· Tree Level {level}</span>
    </h3>
    <p className="font-medium">{TREE_GROWTH_STAGES[level].title}</p>
    <dl className="space-y-1 text-[var(--muted)]">
      <div className="flex flex-wrap justify-between gap-x-2">
        <dt>คำอวยพรสาธารณะ · Public wishes</dt>
        <dd className="font-semibold tabular-nums">{totalHangs}{nextThreshold !== null && " / " + nextThreshold}</dd>
      </div>
      <div className="flex flex-wrap justify-between gap-x-2">
        <dt>กิ่งที่ปลดล็อก · Unlocked</dt>
        <dd className="font-semibold tabular-nums">{capacity} / {maxCapacity}</dd>
      </div>
      <div className="flex flex-wrap justify-between gap-x-2">
        <dt>กิ่งที่มีของประดับ · Occupied</dt>
        <dd className="font-semibold tabular-nums">{occupiedAnchors}</dd>
      </div>
    </dl>
    {lockedOccupied > 0 && <p className="text-[var(--muted)]">{lockedOccupied} กิ่งล็อกที่ยังอ่านได้ · {lockedOccupied} locked branches remain readable</p>}
    <div className="h-1.5 overflow-hidden rounded-full bg-[var(--night)]" role="progressbar"
      aria-label="ความคืบหน้าสู่ระดับถัดไป · Progress toward the next level"
      aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-[var(--action)] transition-all duration-500 motion-reduce:transition-none"
        style={{ width: progress + "%" }} />
    </div>
    {nextThreshold === null ? <p className="font-semibold text-[var(--action)]">ต้นไม้เปล่งประกายเต็มที่ ยังแขวนคำอวยพรได้ · Max level. Keep hanging wishes!</p>
      : <p>{remainingWishes} คำอวยพรถึงระดับถัดไป · {remainingWishes} more wishes
        {additionalAnchors > 0 && <span className="block text-[var(--muted)]">ปลดล็อกอีก {additionalAnchors} กิ่ง · Unlock {additionalAnchors} more branches</span>}</p>}
  </section>;
}

