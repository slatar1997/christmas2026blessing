import Link from "next/link";
import { SiteHeader } from "@/components/ui/SiteHeader";

export default function NewGiftPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title="สร้างกล่องของขวัญ" />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 px-4 py-8">
        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--panel)] shadow-2xl">
          <div className="relative aspect-16/9 w-full overflow-hidden">
            <img
              src="/assets/ui/gift-stage.webp"
              alt="ฉากโต๊ะไม้ริมเจ้าพระยามองเห็นวัดอรุณฯ"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#10251fe0] via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5">
              <p className="text-xs font-semibold text-[var(--action)]">
                Workflow 11 · ระบบกล่องของขวัญ
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[var(--text)] sm:text-3xl">
                สร้างกล่องของขวัญพร้อมพลุข้อความส่วนตัว
              </h2>
            </div>
          </div>
          <div className="p-6">
            <p className="text-sm leading-relaxed text-[var(--muted)]">
              โครงเส้นทาง `/gifts/new` พร้อมเชื่อม Supabase และตรวจวันเปิดถึง 1 ม.ค. 2027 ฝั่งเซิร์ฟเวอร์ใน Workflow 3 &amp; 11
              พร้อมภาพฉากโต๊ะริมน้ำและต้นแบบกล่อง 2.5D ที่ผ่านการทดสอบแล้ว
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/scene/bangkok"
                className="inline-flex min-h-11 items-center rounded-xl bg-[var(--action)] px-5 text-sm font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
              >
                กลับฉากกรุงเทพฯ
              </Link>
              <Link
                href="/activities"
                className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--raised)] px-5 text-sm font-semibold text-[var(--text)] hover:border-[var(--action)]"
              >
                เลือกกิจกรรมอื่น
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
