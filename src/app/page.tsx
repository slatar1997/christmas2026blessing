import { festivalDescription, publicPage } from "@/lib/siteMetadata";
import Link from "next/link";
import { Suspense } from "react";
import { FestivalCounters, FestivalCountersWithData } from "@/components/ui/FestivalCounters";
import { ArrowRight } from "lucide-react";
import { CountdownStrip } from "@/components/ui/CountdownStrip";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { ActivityCard } from "@/components/ui/ActivityCard";
import { LandingBackground } from "@/features/landing/LandingBackground";
import { LandingSnow } from "@/components/ui/LandingSnow";
import { getServerClockSnapshot } from "@/lib/server/time";
import { ACTIVITIES } from "@/config/activities";

export const dynamic = "force-dynamic";

export const metadata = publicPage(
  "/",
  "คริสต์มาสและปีใหม่ · Christmas & Happy New Year 2027",
  festivalDescription,
);

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="landing festival-hero">
          <LandingBackground />
          <LandingSnow />
          <div className="festival-container festival-hero-content">
            <h1 data-landing-flight-floor lang="en">
              <span>Christmas 2026</span>
              <span>&amp; New Year 2027</span>
            </h1>
            <p>ประดับต้นคริสต์มาส ฝากคำอวยพร และนับถอยหลังไปด้วยกัน</p>
            <Link href="/scene/bangkok" prefetch={false} className="festival-button festival-button-primary">
              เข้าสู่เทศกาล <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <div className="festival-hero-countdown">
              <CountdownStrip initialNowMs={getServerClockSnapshot().nowMs} />
            </div>
          </div>
        </section>

        <section className="festival-container festival-home-activities" aria-labelledby="festival-start-title">
          <div className="festival-section-heading">
            <h2 id="festival-start-title">เริ่มต้นที่นี่</h2>
            <Link href="/activities">ดูกิจกรรมทั้งหมด <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <div className="festival-activity-grid">
            {ACTIVITIES.slice(0, 3).map(activity => <ActivityCard key={activity.id} activity={activity} />)}
          </div>
        </section>

        <div className="festival-container festival-home-totals">
          <Suspense fallback={<FestivalCounters />}>
            <FestivalCountersWithData />
          </Suspense>
        </div>
      </main>
    </>
  );
}
