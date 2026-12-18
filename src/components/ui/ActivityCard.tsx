import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ACTIVITIES } from "@/config/activities";

export function ActivityCard({ activity, eager = false }: {
  activity: typeof ACTIVITIES[number];
  eager?: boolean;
}) {
  return (
    <Link href={activity.href} prefetch={false} className="festival-activity">
      <div className="festival-activity-media">
        <Image src={activity.image} alt="" fill unoptimized sizes="(min-width: 900px) 360px, (min-width: 600px) 50vw, 100vw"
          loading={eager ? "eager" : "lazy"} />
      </div>
      <div className="festival-activity-text">
        <h3>{activity.title}</h3>
        <p>{activity.description}</p>
        <ArrowUpRight size={19} aria-hidden="true" />
      </div>
    </Link>
  );
}
