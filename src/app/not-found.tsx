import Link from "next/link";
import { SiteHeader } from "@/components/ui/SiteHeader";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title="ไม่พบหน้าที่ต้องการ" />
      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-6 text-center shadow-xl">
          <p className="font-display text-4xl font-bold text-[var(--action)]">404</p>
          <h2 className="mt-2 text-xl font-bold text-[var(--text)]">
            ไม่พบหน้าหรือสถานที่นี้
          </h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            ลิงก์อาจไม่ถูกต้องหรือสถานที่ยังไม่ได้เปิดใช้งาน กลับไปเลือกสถานที่หรือกิจกรรมได้เลย
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/activities"
              className="inline-flex min-h-11 items-center rounded-xl bg-[var(--action)] px-5 text-sm font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
            >
              เลือกกิจกรรม
            </Link>
            <Link
              href="/locations"
              className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--raised)] px-5 text-sm font-semibold text-[var(--text)] hover:border-[var(--action)]"
            >
              เลือกสถานที่
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
