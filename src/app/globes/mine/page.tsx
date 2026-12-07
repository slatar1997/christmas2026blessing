import { SiteHeader } from "@/components/ui/SiteHeader";
import { MySnowGlobes } from "@/features/globes/MySnowGlobes";

export const metadata = { robots: { index: false, follow: false } };

export default function MySnowGlobesPage() {
  return <div className="min-h-dvh bg-[var(--night)]">
    <SiteHeader title="ลูกแก้วหิมะของฉัน" />
    <MySnowGlobes />
  </div>;
}
