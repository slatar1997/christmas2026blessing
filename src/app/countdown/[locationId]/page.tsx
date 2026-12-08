import { publicPage, festivalName, siteUrl } from "@/lib/siteMetadata";
import { notFound } from "next/navigation";
import { getLocation } from "@/config/locations";
import { FIREWORKS_DURATION_MS, getServerClockSnapshot } from "@/lib/server/time";
import { FireworksShow } from "@/scenes/FireworksShow";
import { readCountdownContext } from "@/scenes/countdownNavigation";
import { getSceneVariants } from "@/scenes/sceneFraming";
import type { NightProfile } from "@/scenes/NightScene";
import { getTreeAnchors } from "@/config/tree";
import { getSceneAnchorConfig } from "@/config/treeAnchorConfig";
import profiles from "@/scenes/nightLightingProfiles.json";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params, searchParams }: {
  params: Promise<{ locationId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const location = getLocation((await params).locationId);
  if (!location?.hasScene) return { robots: { index: false, follow: false } };
  const query = await searchParams;
  const metadata = publicPage(`/countdown/${location.id}`,
    `เคาท์ดาวน์ปีใหม่ 2027 ${location.nameTh} · ${location.nameEn}`, `เคาท์ดาวน์และชมพลุปีใหม่พร้อมกันเวลาไทย · Watch the synchronized New Year 2027 fireworks in ${location.nameEn}.`, location.previewImage ?? undefined);
  return query.preview !== undefined || query.message !== undefined || query.room !== undefined
    ? { ...metadata, robots: { index: false, follow: false } } : metadata;
}

export default async function CountdownPage({ params, searchParams }: {
  params: Promise<{ locationId: string }>;
  searchParams: Promise<{ room?: string; preview?: string; message?: string }>;
}) {
  const { locationId } = await params;
  const location = getLocation(locationId);
  if (!location?.hasScene) notFound();
  const clock = getServerClockSnapshot();
  const { room, preview, message } = await searchParams;
  const context = readCountdownContext(room, preview, message);
  const previewStart = context.previewStart;
  const activePreview = previewStart !== undefined && previewStart <= clock.nowMs + 2000 &&
    clock.nowMs - previewStart < FIREWORKS_DURATION_MS ? previewStart : null;
  const variants = getSceneVariants(location);
  const anchors = getSceneAnchorConfig(location);
  const treeLayout = Object.fromEntries(variants.map(({ image, anchors: variantAnchors }) => [
    image, [...(variantAnchors ?? getTreeAnchors(location)), ...(anchors.images[image] ?? [])].slice(0, anchors.cap),
  ]));
  const catalog = profiles as unknown as Record<string, NightProfile>;
  const lighting = Object.fromEntries(variants.map(({ image }) => [image, catalog[image]]));
  const event = {
    "@context": "https://schema.org", "@type": "Event",
    name: "Happy New Year 2027 · โชว์พลุปีใหม่",
    startDate: "2027-01-01T00:00:00+07:00", endDate: "2027-01-01T00:02:00+07:00",
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    location: { "@type": "VirtualLocation", url: new URL("/countdown/bangkok", siteUrl()).href },
    organizer: { "@type": "Organization", name: festivalName, url: siteUrl().href },
  };
  return <>
    {location.id === "bangkok" && !room && !preview && !message &&
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(event).replace(/</g, "\\u003c") }} />}
    <FireworksShow key={location.id} locationId={location.id} locationName={location.nameTh}
    locationEnglish={location.nameEn} initialNowMs={clock.nowMs} initialRoom={context.room} initialPreview={activePreview}
    initialMessage={activePreview === null ? "" : context.message ?? ""} variants={variants} profiles={lighting} treeLayout={treeLayout} />
  </>;
}
