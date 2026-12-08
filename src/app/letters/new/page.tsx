import { isGiftAttachmentToken } from "@/features/gifts/giftDraftData";
import { publicPage } from "@/lib/siteMetadata";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { LetterWorkshop } from "@/features/letters/LetterWorkshop";

export const metadata = publicPage("/letters/new", "เขียนจดหมายซานต้า · Write a Santa Letter", "สร้างจดหมายซานต้าด้วยกระดาษและสติกเกอร์ที่เลือกเอง · Create a personalized Santa letter.");

export default async function NewLetterPage({ searchParams }: {
  searchParams: Promise<{ gift?: string }>;
}) {
  const { gift } = await searchParams;
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--night)]">
      <SiteHeader title="เขียนจดหมายซานต้า" />
      <main className="flex flex-1 flex-col">
        <LetterWorkshop giftDraft={isGiftAttachmentToken(gift) ? gift : undefined} />
      </main>
    </div>
  );
}
