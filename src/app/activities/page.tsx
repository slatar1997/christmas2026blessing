import { publicPage } from "@/lib/siteMetadata";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { ActivityCard } from "@/components/ui/ActivityCard";
import { ACTIVITIES } from "@/config/activities";

export const metadata = publicPage("/activities", "กิจกรรมเทศกาล · Christmas & New Year Activities", "เลือกกิจกรรมคริสต์มาสและปีใหม่ · Explore Christmas wishes, Santa letters, snow globes, gifts, and the New Year show.");

const collections = [
  { id: "make", title: "สร้างและส่งให้คนพิเศษ", activities: ACTIVITIES.filter(({ id }) => id === "letter" || id === "globe" || id === "gift") },
  { id: "explore", title: "ออกไปสัมผัสเทศกาล", activities: ACTIVITIES.filter(({ id }) => id === "tree" || id === "locations" || id === "countdown") },
];

export default function ActivitiesPage() {
  return (
    <div className="min-h-dvh">
      <SiteHeader title="กิจกรรมเทศกาล" />
      <main className="festival-container festival-directory">
        {collections.map(({ id, title, activities }) => (
          <section key={id} aria-labelledby={id}>
            <div className="festival-section-heading"><h2 id={id}>{title}</h2></div>
            <div className="festival-activity-grid">
              {activities.map((activity, index) => <ActivityCard key={activity.id} activity={activity} eager={id === "make" && index === 0} />)}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
