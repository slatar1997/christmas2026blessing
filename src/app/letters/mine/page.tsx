import { SiteHeader } from "@/components/ui/SiteHeader";
import { MyLetters } from "@/features/letters/MyLetters";

export const metadata = { robots: { index: false, follow: false } };

export default function MyLettersPage() {
  return <div className="flex min-h-dvh flex-col bg-[var(--night)]">
    <SiteHeader title="จดหมายซานต้า" />
    <MyLetters />
  </div>;
}
