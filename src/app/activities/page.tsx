import { publicPage } from "@/lib/siteMetadata";
import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { ACTIVITIES } from "@/config/activities";

export const metadata = publicPage("/activities", "กิจกรรมเทศกาล · Christmas & New Year Activities", "เลือกกิจกรรมคริสต์มาสและปีใหม่ · Explore Christmas wishes, Santa letters, snow globes, gifts, and the New Year show.");

export default function ActivitiesPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title="เลือกกิจกรรม" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8 sm:py-10">
        <h2 className="mb-6 text-2xl font-bold text-[var(--text)] sm:text-4xl">
          เลือกกิจกรรม
        </h2>
        <nav
          aria-label="กิจกรรมเทศกาล"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4"
        >
          {ACTIVITIES.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--raised)] transition hover:border-[var(--action)] hover:bg-[#2a4a3b]"
            >
              <div className="relative aspect-16/10 w-full overflow-hidden bg-[var(--panel)]">
                <Image unoptimized
                  src={item.image}
                  alt=""
                  fill
                  sizes="(max-width: 639px) 50vw, (max-width: 1151px) 33vw, 360px"
                  className="object-cover transition duration-300 group-hover:scale-105"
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
