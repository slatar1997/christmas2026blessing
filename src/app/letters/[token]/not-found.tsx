import Link from "next/link";
import { SiteHeader } from "@/components/ui/SiteHeader";

export default function LetterNotFound() {
  return <div className="min-h-dvh bg-[var(--night)]">
    <SiteHeader title="จดหมายซานต้า" />
    <main className="mx-auto grid max-w-lg justify-items-center gap-4 px-6 py-16 text-center">
      <h1 className="text-2xl font-bold text-[var(--action)]">เปิดจดหมายนี้ไม่ได้ · Letter unavailable</h1>
      <p className="text-sm text-[var(--muted)]">ลองตรวจลิงก์อีกครั้ง หรือเปิดจากกล่องของขวัญที่ได้รับ · Check the link or open it from the gift you received.</p>
      <Link className="festival-button festival-button-primary min-h-11" href="/letters/new">เขียนจดหมาย · Write a letter</Link>
    </main>
  </div>;
}
