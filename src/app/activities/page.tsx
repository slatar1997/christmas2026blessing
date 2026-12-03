import Link from "next/link";
import { SiteHeader } from "@/components/ui/SiteHeader";

const ACTIVITIES = [
  {
    href: "/locations",
    title: "เลือกสถานที่",
    image: "/assets/ui/christmas-village.webp",
  },
  {
    href: "/scene/bangkok?mode=decorate",
    title: "ประดับต้นคริสต์มาส",
    image: "/assets/scenes/bangkok-preview.webp",
  },
  {
    href: "/letters/new",
    title: "เขียนจดหมายซานต้า",
    image: "/assets/ui/activity-letter.webp",
  },
  {
    href: "/globes/new",
    title: "สร้างลูกแก้วหิมะ",
    image: "/assets/ui/activity-globe.webp",
  },
  {
    href: "/gifts/new",
    title: "สร้างกล่องของขวัญ",
    image: "/assets/ui/activity-gift.webp",
  },
  {
    href: "/community/bangkok",
    title: "ชุมชนคำอวยพร",
    image: "/assets/ui/activity-wishes.webp",
  },
  {
    href: "/countdown/bangkok",
    title: "เคาท์ดาวน์พร้อมกัน",
    image: "/assets/ui/activity-countdown.webp",
  },
  {
    href: "/scene/bangkok",
    title: "เข้าฉากกรุงเทพมหานคร",
    image: "/assets/ui/activity-fireworks.webp",
  },
];

export default function ActivitiesPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[radial-gradient(ellipse_at_50%_0%,#213c31,#10251f_64%)]">
      <SiteHeader title="เลือกกิจกรรม" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8 sm:py-10">
        <h2 className="mb-6 text-2xl font-bold text-[var(--text)] sm:text-4xl">
          เลือกกิจกรรม
        </h2>
        <nav
          aria-label="กิจกรรมเทศกาล"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
        >
          {ACTIVITIES.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--raised)] transition hover:border-[var(--action)] hover:bg-[#2a4a3b]"
            >
              <div className="aspect-16/10 w-full overflow-hidden bg-[var(--panel)]">
                <img
                  src={item.image}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </div>
              <span className="flex min-h-14 items-center justify-between gap-2 px-3 py-2.5 text-sm font-bold text-[var(--text)] sm:text-base">
                <span>{item.title}</span>
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rotate-45 border-r-2 border-t-2 border-[var(--action)]"
                />
              </span>
            </Link>
          ))}
        </nav>
      </main>
    </div>
  );
}
