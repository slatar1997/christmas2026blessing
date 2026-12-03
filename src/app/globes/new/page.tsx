import Link from "next/link";
import { SiteHeader } from "@/components/ui/SiteHeader";

export default function NewGlobePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title="สร้างลูกแก้วหิมะ" />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-6 shadow-xl">
          <p className="text-xs font-semibold text-[var(--action)]">
            Workflow 9 · ระบบลูกแก้วหิมะ 3D (Lazy-loaded R3F)
          </p>
          <h2 className="mt-1 text-2xl font-bold text-[var(--text)]">
            สร้างลูกแก้วหิมะ
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            เส้นทางนี้แยกโหลด Three.js / React Three Fiber เฉพาะเมื่อเข้ากิจกรรมลูกแก้วหิมะ
            เพื่อให้หน้าแรกและฉากสถานที่โหลดเร็วบนมือถือตามข้อกำหนด Workflow 2 &amp; 9
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/activities"
              className="inline-flex min-h-11 items-center rounded-xl bg-[var(--action)] px-5 text-sm font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
            >
              กลับหน้ากิจกรรม
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
