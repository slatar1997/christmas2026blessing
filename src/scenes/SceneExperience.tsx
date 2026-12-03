"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, Sparkles, Snowflake, Users, WifiOff, X } from "lucide-react";
import type { FestivalLocation } from "@/config/locations";
import { getTreeAnchors } from "@/config/tree";
import { CommunityWishes } from "@/features/community/CommunityWishes";
import { TreeGrowthOverlay } from "@/features/community/TreeGrowthOverlay";
import { useCommunityTree, type TreeOrnament } from "@/features/community/useCommunityTree";
import { TREE_GROWTH_STAGES } from "@/features/community/wishes";
import { enqueueWishOutbox, removeQueuedWish, sendWish } from "@/lib/client/offlineOutbox";
import { ANCHOR_TARGET_SIZE, frameScene, getAnchorHitAreas } from "./sceneFraming";

const ORNAMENTS = [
  { id: "cranberry", label: "ลูกแก้วแดง", pos: "0% 0%" },
  { id: "starlight", label: "ดาวทอง", pos: "100% 0%" },
  { id: "evergreen", label: "แก้วเขียว", pos: "0% 100%" },
  { id: "bell", label: "กระดิ่ง", pos: "100% 100%" },
] as const;

const LANDSCAPE_TREE_BOUNDS: Record<string, NonNullable<FestivalLocation["treeBounds"]>> = {
  bangkok: [48, 12, 39, 76],
  phuket: [65, 17, 22, 67],
  "chiang-rai": [70, 15, 24, 61],
  "united-kingdom": [68, 15, 24, 67],
  france: [66, 21, 24, 66],
  japan: [70, 16, 24, 71],
  finland: [73, 12, 25, 69],
  italy: [65, 13, 29, 74],
  "united-states": [70, 12, 25, 73],
  australia: [75, 14, 23, 62],
  singapore: [69, 15, 27, 67],
};

const PORTRAIT_QUERY = "(max-width: 900px) and (orientation: portrait)";
const BANGKOK_PORTRAIT_TREE: NonNullable<FestivalLocation["treeBounds"]> = [38, 23, 46, 52];

function subscribeToPortrait(onChange: () => void) {
  const media = window.matchMedia(PORTRAIT_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getPortraitSnapshot() {
  return window.matchMedia(PORTRAIT_QUERY).matches;
}

const getServerPortraitSnapshot = () => false;

const SNOW_SEEDS = Array.from({ length: 36 }, (_, i) => ({
  left: `${(i * 29 + 5) % 96}%`,
  size: `${i % 3 === 0 ? 4 : 2.5}px`,
  dur: `${7 + (i % 6) * 1.6}s`,
  del: `${-(i % 9) * 0.9}s`,
  opacity: i % 3 === 0 ? 0.8 : 0.5,
}));

const MIN_ORNAMENT_PX = 28;
const MAX_ORNAMENT_PX = 52;

export function SceneExperience({
  location,
  initialMode = "scene",
}: {
  location: FestivalLocation;
  initialMode?: "scene" | "decorate" | "community";
}) {
  const [snowOn, setSnowOn] = useState(true);

  return (
    <SceneExperienceStage
      key={location.id}
      location={location}
      initialMode={initialMode}
      snowOn={snowOn}
      onToggleSnow={() => setSnowOn((v) => !v)}
    />
  );
}

function SceneExperienceStage({
  location,
  initialMode,
  snowOn,
  onToggleSnow,
}: {
  location: FestivalLocation;
  initialMode: "scene" | "decorate" | "community";
  snowOn: boolean;
  onToggleSnow: () => void;
}) {
  const branchPoints = getTreeAnchors(location);
  const occlusionClipId = useId();
  const viewportRef = useRef<HTMLElement | null>(null);
  const drawerTriggerRef = useRef<HTMLButtonElement | null>(null);
  const drawerCloseRef = useRef<HTMLButtonElement | null>(null);
  const firstAnchorRef = useRef<HTMLButtonElement | null>(null);
  const storyRef = useRef<HTMLDivElement | null>(null);
  const drawerId = useId();
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [storyHeight, setStoryHeight] = useState(0);
  const [mode, setMode] = useState<"scene" | "decorate" | "community">(initialMode);
  const [drawerOpen, setDrawerOpen] = useState(initialMode !== "scene");
  const [selectedOrnament, setSelectedOrnament] = useState<string>(ORNAMENTS[0].id);
  const [selectedAnchor, setSelectedAnchor] = useState<number | null>(null);
  const [sender, setSender] = useState("");
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [activeWish, setActiveWish] = useState<TreeOrnament | null>(null);
  const [notice, setNotice] = useState("");
  const [saveError, setSaveError] = useState("");
  const attempt = useRef<{ signature: string; idempotencyKey: string } | null>(null);
  const { growth, wishByAnchor, isOffline, onlineCount, treeError, confirmWish, retryTree } =
    useCommunityTree(location.id, branchPoints.length);

  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = el;
      setViewport((previous) => previous.width === width && previous.height === height ? previous : { width, height });
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (mode !== "scene" || !storyRef.current) return;
    const story = storyRef.current;
    const measure = () => setStoryHeight(Math.ceil(story.getBoundingClientRect().height));
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(story);
    return () => observer.disconnect();
  }, [mode]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3400);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!activeWish && !drawerOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (activeWish) {
        setActiveWish(null);
      } else {
        setDrawerOpen(false);
        drawerTriggerRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeWish, drawerOpen]);

  useEffect(() => {
    if (drawerOpen) drawerCloseRef.current?.focus({ preventScroll: true });
  }, [drawerOpen]);

  const prefersPortrait = useSyncExternalStore(subscribeToPortrait, getPortraitSnapshot, getServerPortraitSnapshot);
  const portraitImage = prefersPortrait ? location.portraitImage : null;
  const sceneImage = portraitImage ?? location.sceneImage ?? "/assets/scenes/bangkok.webp";
  const treeBounds = portraitImage
    ? BANGKOK_PORTRAIT_TREE
    : location.treeBounds ?? LANDSCAPE_TREE_BOUNDS[location.id] ?? LANDSCAPE_TREE_BOUNDS.bangkok;
  const [treeLeft, treeTop, treeWidth, treeHeight] = treeBounds;
  const anchors = branchPoints.map(([x, y]) => [
    treeLeft + x * treeWidth,
    treeTop + y * treeHeight,
  ]);
  const aspect = portraitImage ? 860 / 1290
    : location.treeBounds ? 1
    : location.id === "bangkok" ? 1585 / 992
    : 16 / 9;
  const frame = viewport.width && viewport.height
    ? frameScene(viewport, aspect, treeBounds, mode === "decorate")
    : null;
  const anchorHitAreas = frame ? getAnchorHitAreas(anchors, frame) : [];
  const imageSizes = frame ? `${Math.ceil(frame.width)}px` : "100vw";
  const sidebarWidth = frame ? Math.floor(Math.min(336, frame.treeLeft - 40, viewport.width - 32)) : 0;
  const compact = viewport.width < 768 || viewport.height < 440 || sidebarWidth < 240;
  const compactSideWidth = viewport.width > viewport.height && sidebarWidth >= 240 ? sidebarWidth : undefined;
  const lowestAnchor = Math.max(...anchors.map(([, y]) => y));
  const anchorBottom = frame ? frame.y + (lowestAnchor / 100) * frame.height + ANCHOR_TARGET_SIZE / 2 : 0;
  const sheetSpace = viewport.height - anchorBottom - 16;
  const compactLimit = compactSideWidth
    ? viewport.height * 0.55
    : Math.min(viewport.height * 0.48, Math.max(120, sheetSpace));
  const compactMaxHeight = mode === "scene"
    ? Math.min(compactLimit, Math.max(80, viewport.height - storyHeight - 136))
    : compactLimit;
  const compactStoryBottom = drawerOpen ? `calc(${compactMaxHeight + 24}px + env(safe-area-inset-bottom))` : undefined;

  const ornamentWidthPct = Math.max(3.6, Math.min(7.2, treeWidth * (portraitImage ? 0.145 : 0.105)));
  const effectiveOrnamentWidthPct = frame
    ? (Math.min(MAX_ORNAMENT_PX, Math.max(MIN_ORNAMENT_PX, (ornamentWidthPct / 100) * frame.width)) / frame.width) * 100
    : ornamentWidthPct;
  const growthLevel = growth?.level ?? 1;
  const growthStage = TREE_GROWTH_STAGES[growthLevel];
  const growthPct = growth && growth.capacity > 0
    ? Math.min(100, Math.round((growth.occupiedAnchors / growth.capacity) * 100))
    : 0;
  const isTreeFull = Boolean(growth && growth.capacity > 0 && growth.occupiedAnchors >= growth.capacity);
  const occludedAnchors = anchors
    .map(([x, y], index) => {
      const hasOrnament = (mode === "decorate" && selectedAnchor === index) || wishByAnchor.has(index);
      return hasOrnament ? { index, x, y } : null;
    })
    .filter((entry): entry is { index: number; x: number; y: number } => entry !== null);

  const selectedWish = selectedAnchor === null ? undefined : wishByAnchor.get(selectedAnchor);

  async function handleHang(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (selectedAnchor === null || !trimmed || saving) return;

    setSaving(true);
    setSaveError("");
    const draft = {
      locationId: location.id,
      anchorIndex: selectedAnchor,
      ornamentType: selectedOrnament,
      senderName: sender.trim() || null,
      message: trimmed,
    };

    const signature = JSON.stringify(draft);
    if (attempt.current?.signature !== signature) {
      if (attempt.current) removeQueuedWish(attempt.current.idempotencyKey);
      attempt.current = {
        signature,
        idempotencyKey: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      };
    }

    const payload = { ...draft, idempotencyKey: attempt.current.idempotencyKey };
    const queued = enqueueWishOutbox(payload);
    try {
      if (navigator.onLine) {
        const result = await sendWish(payload);
        if (!result.wish) {
          if (result.rejected) {
            removeQueuedWish(payload.idempotencyKey);
            attempt.current = null;
          }
          setSaveError(result.error ?? "บันทึกคำอวยพรไม่สำเร็จ ลองใหม่อีกครั้ง");
          return;
        }
        confirmWish(result.wish);
        setNotice("แขวนคำอวยพรบนต้นไม้แล้ว");
      } else if (queued) {
        setNotice("เก็บคำอวยพรไว้แล้ว จะส่งเมื่อกลับมาออนไลน์");
      } else {
        setSaveError("เก็บคำอวยพรในเครื่องไม่สำเร็จ ลองอีกครั้งเมื่อออนไลน์");
        return;
      }

      attempt.current = null;
      setText("");
      setSender("");
      setSelectedAnchor(null);
      setMode("scene");
    } catch {
      setSaveError("ยืนยันการแขวนไม่ได้ ลองใหม่อีกครั้ง");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="absolute inset-0 overflow-hidden bg-[var(--night)]">
      {/* Main 2D/2.5D Photorealistic Stage */}
      <section
        ref={viewportRef}
        data-scene-viewport
        aria-label={`ฉาก ${location.nameTh}`}
        className="absolute inset-0 overflow-hidden [container-type:size]"
      >
        {frame?.needsFill && (
          <Image
            src={sceneImage}
            alt=""
            aria-hidden="true"
            fill
            sizes="320px"
            className="pointer-events-none scale-110 object-cover opacity-40 blur-3xl"
          />
        )}
        <div
          data-scene-frame
          className="absolute"
          style={frame ? {
            left: frame.x, top: frame.y, width: frame.width, height: frame.height,
          } : {
            left: "50%", top: "50%", translate: "-50% -50%",
            width: `min(100cqw, ${aspect * 100}cqh)`, aspectRatio: aspect,
          }}
        >
          <Image
            src={sceneImage}
            alt={`ต้นคริสต์มาสในฉาก ${location.nameTh}`}
            fill
            sizes={imageSizes}
            loading="eager"
            fetchPriority="high"
            className="object-contain"
          />

          {/* Progressive Community Tree Growth lights & L6 celebration (aligned to treeBounds) */}
          <TreeGrowthOverlay level={growthLevel} treeBounds={treeBounds} />

          {/* Visual ornaments layer (proportional to tree size, hanging from branch anchors) */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {anchors.map(([x, y], index) => {
              const wish = wishByAnchor.get(index);
              const isSelected = mode === "decorate" && selectedAnchor === index;
              const ornamentId = isSelected ? selectedOrnament : wish?.ornament;
              const ornamentMeta = ORNAMENTS.find((o) => o.id === ornamentId);
              if (!ornamentMeta) return null;

              return (
                <div
                  key={`ornament-${index}`}
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    width: `${ornamentWidthPct}%`,
                    minWidth: `${MIN_ORNAMENT_PX}px`,
                    maxWidth: `${MAX_ORNAMENT_PX}px`,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-[22%] aspect-square"
                >
                  <span className="absolute left-1/2 top-0 h-2.5 w-px -translate-x-1/2 -translate-y-1 bg-[var(--action)]/75" />
                  <span
                    style={{
                      backgroundImage: "url(/assets/ui/ornaments.webp)",
                      backgroundSize: "200% 200%",
                      backgroundPosition: ornamentMeta.pos,
                    }}
                    className={`block h-full w-full drop-shadow-[0_4px_7px_rgba(0,0,0,0.68)] transition-transform duration-200 ${
                      isSelected ? "scale-110 brightness-110" : ""
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Photo-matched Branch Occlusion Mask: real scene pine needles overlap ornament hangers */}
          {occludedAnchors.length > 0 && (
            <>
              <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
                <defs>
                  <clipPath id={occlusionClipId} clipPathUnits="objectBoundingBox">
                    {occludedAnchors.map(({ index, x, y }) => {
                      const cx = x / 100;
                      const cy = Math.max(0, y / 100 - effectiveOrnamentWidthPct * 0.0012 * aspect);
                      const rx = (effectiveOrnamentWidthPct / 100) * 0.44;
                      const ry = rx * 0.42 * aspect;
                      return (
                        <ellipse
                          key={`mask-${index}`}
                          cx={cx}
                          cy={cy}
                          rx={rx}
                          ry={ry}
                        />
                      );
                    })}
                  </clipPath>
                </defs>
              </svg>
              <div
                aria-hidden="true"
                data-tree-occlusion-mask="true"
                className="pointer-events-none absolute inset-0"
                style={{ clipPath: `url(#${occlusionClipId})` }}
              >
                <Image
                  src={sceneImage}
                  alt=""
                  aria-hidden="true"
                  fill
                  sizes={imageSizes}
                  className="object-contain"
                />
              </div>
            </>
          )}

          {/* Interactive branch anchors (accessible hit targets & decorate-mode selectors) */}
          <div className="pointer-events-none absolute inset-0">
            {anchors.map(([x, y], index) => {
              const wish = wishByAnchor.get(index);
              const isSelected = mode === "decorate" && selectedAnchor === index;
              const visible = mode === "decorate" || Boolean(wish);
              if (!visible) return null;

              return (
                <button
                  key={index}
                  ref={index === 0 ? firstAnchorRef : undefined}
                  data-tree-anchor={index}
                  type="button"
                  disabled={mode === "decorate" && saving}
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    width: ANCHOR_TARGET_SIZE,
                    height: ANCHOR_TARGET_SIZE,
                  }}
                  aria-label={
                    mode === "decorate"
                      ? `เลือกกิ่งที่ ${index + 1}`
                      : `อ่านคำอวยพร กิ่งที่ ${index + 1}`
                  }
                  onClick={() => {
                    if (mode === "decorate") {
                      setSelectedAnchor(index);
                      setDrawerOpen(true);
                    } else if (wish) {
                      setActiveWish(wish);
                    }
                  }}
                  className="group absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-auto absolute inset-0 rounded-full"
                    style={{ clipPath: anchorHitAreas[index] }}
                  />
                  {mode === "decorate" && (
                    <span
                      className={`pointer-events-none absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border transition group-focus-visible:outline-2 ${
                        isSelected
                          ? "border-[var(--action-ink)] bg-[var(--action)] shadow-[0_0_16px_#f2c572]"
                          : "border-[var(--action-hover)] bg-[#10251fcc]"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Snow atmosphere */}
        {snowOn && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {SNOW_SEEDS.map((s, idx) => (
              <span
                key={idx}
                className="snow-particle"
                style={
                  {
                    left: s.left,
                    width: s.size,
                    height: s.size,
                    opacity: s.opacity,
                    "--dur": s.dur,
                    "--del": s.del,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}

        {/* Scrim */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081512cc] via-transparent to-[#08151255]"
          aria-hidden="true"
        />

        {/* Single-row top controls */}
        <div
          className="absolute inset-x-3 top-[4.25rem] z-20 flex items-center justify-between gap-2 sm:inset-x-5 sm:top-[4.5rem]"
        >
          <div className="flex items-center gap-2">
            {mode === "decorate" ? (
              <button
                type="button"
                onClick={() => setMode("scene")}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--action)]/60 bg-[var(--night)]/90 px-4 text-sm font-bold text-[var(--action)] backdrop-blur-md hover:bg-[var(--raised)]"
              >
                ← กลับฉากเต็ม
              </button>
            ) : (
              <Link
                href="/locations"
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--night)]/90 px-4 text-sm font-semibold text-[var(--text)] backdrop-blur-md hover:border-[var(--action)]"
              >
                <span className="text-xs text-[var(--action)]" aria-hidden="true">
                  ●
                </span>
                <span>{location.nameTh}</span>
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2">
            {growth && (
              <span
                data-growth-badge="true"
                className={`hidden min-h-10 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold backdrop-blur-md sm:inline-flex ${
                  growth.level === 6
                    ? "border-[var(--action)] bg-[var(--night)]/95 text-[var(--action)] shadow-[0_0_14px_rgba(242,197,114,0.3)]"
                    : "border-[var(--border)] bg-[var(--night)]/90 text-[var(--text)]"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--action)]" aria-hidden="true" />
                <span>
                  ระดับ {growth.level}/6 · {growth.totalHangs} คำอวยพร
                </span>
              </span>
            )}
            {isOffline ? (
              <span className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--night)]/90 px-3 text-xs font-semibold text-[var(--muted)] backdrop-blur-md">
                <WifiOff className="h-3.5 w-3.5 text-[var(--error)]" aria-hidden="true" />
                ออฟไลน์
              </span>
            ) : (
              <span className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--night)]/90 px-3 text-xs font-semibold text-[var(--success)] backdrop-blur-md">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Online {onlineCount} คน
              </span>
            )}
            <button
              type="button"
              onClick={onToggleSnow}
              aria-pressed={snowOn}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold backdrop-blur-md transition ${
                snowOn
                  ? "border-[var(--action)]/70 bg-[var(--night)]/90 text-[var(--action)]"
                  : "border-[var(--border)] bg-[var(--night)]/85 text-[var(--muted)]"
              }`}
            >
              <Snowflake className="h-4 w-4" aria-hidden="true" />
              <span>หิมะ</span>
            </button>
          </div>
        </div>

        {/* Story overlay in scene mode */}
        {mode === "scene" && (
          <div
            ref={storyRef}
            data-scene-story
            className={`pointer-events-none absolute left-4 z-10 max-w-[calc(100%-2rem)] sm:left-10 sm:max-w-md ${compact ? "bottom-[calc(env(safe-area-inset-bottom)+4.75rem)]" : "bottom-10"}`}
            style={compact && drawerOpen ? { bottom: compactStoryBottom } : undefined}
          >
            <p className="mb-1 text-sm font-medium text-[var(--action-hover)]">
              {location.landmark}
            </p>
            <h2
              lang="en"
              className={`font-display font-bold leading-[0.88] text-[var(--text)] drop-shadow-[0_4px_24px_rgba(8,21,18,0.85)] ${compact && viewport.height < 540 ? "text-3xl" : "text-5xl sm:text-7xl"}`}
            >
              Christmas
              <br />
              in {location.nameEn}
            </h2>
            <p className={`mt-3 hidden text-sm text-[var(--text)]/90 ${compact && viewport.height < 540 ? "" : "sm:block"}`}>
              ฝากคำอวยพรบนกิ่งไม้ในคืนคริสต์มาส
            </p>
            <div className="pointer-events-auto mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMode("decorate");
                  setDrawerOpen(true);
                }}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[var(--action)] px-5 text-sm font-bold text-[var(--action-ink)] shadow-lg transition hover:bg-[var(--action-hover)]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>ประดับต้นคริสต์มาส</span>
              </button>
              <Link
                href="/gifts/new"
                className="inline-flex min-h-12 items-center rounded-xl border border-[var(--border)] bg-[var(--panel)]/90 px-4 text-sm font-semibold text-[var(--text)] backdrop-blur-md hover:border-[var(--action)]"
              >
                สร้างกล่องของขวัญ
              </Link>
            </div>
          </div>
        )}
      </section>

      <button
        ref={drawerTriggerRef}
        type="button"
        onClick={() => setDrawerOpen(true)}
        aria-expanded={drawerOpen}
        aria-controls={drawerId}
        aria-label="กางแผงกิจกรรม"
        tabIndex={drawerOpen ? -1 : 0}
        className={`absolute z-30 inline-flex h-11 items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--panel)]/85 text-[var(--action)] shadow-lg backdrop-blur-sm hover:bg-[var(--raised)] motion-safe:transition-opacity ${
          compact
            ? "bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] left-3 rounded-full px-3 text-xs font-bold"
            : "left-0 top-1/2 w-11 -translate-y-1/2 rounded-r-xl border-l-0"
        } ${drawerOpen ? "pointer-events-none opacity-0" : ""}`}
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
        {compact && <span>กิจกรรม</span>}
      </button>
      <aside
        id={drawerId}
        data-scene-drawer={compact ? "compact" : "sidebar"}
        aria-label="แผงกิจกรรม"
        aria-hidden={!drawerOpen}
        inert={!drawerOpen}
        className={`absolute z-30 flex min-h-0 flex-col overflow-hidden border border-[var(--border)] bg-[var(--panel)]/90 shadow-2xl backdrop-blur-sm motion-safe:transition-[translate,opacity] motion-safe:duration-300 motion-safe:ease-out ${
          compact
            ? `bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] rounded-2xl ${compactSideWidth ? "left-3" : "inset-x-3 mx-auto max-w-lg"}`
            : "left-4 top-[7.5rem] rounded-3xl"
        } ${drawerOpen ? "opacity-100" : `pointer-events-none opacity-0 ${compact ? "translate-y-[calc(100%+1rem)]" : "-translate-x-[calc(100%+1rem)]"}`}`}
        style={compact
          ? {
            width: compactSideWidth,
            maxHeight: compactMaxHeight ? `calc(${compactMaxHeight}px - env(safe-area-inset-bottom))` : "48dvh",
          }
          : {
            width: sidebarWidth,
            maxHeight: mode === "scene"
              ? `calc(100% - ${172 + storyHeight}px)`
              : "calc(100% - 8.5rem)",
          }}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-1">
          <h3 className="text-sm font-bold text-[var(--text)]">กิจกรรม</h3>
          {compact && mode !== "community" && (
            <button
              type="button"
              onClick={() => {
                setMode("decorate");
                setDrawerOpen(false);
                window.requestAnimationFrame(() => firstAnchorRef.current?.focus({ preventScroll: true }));
              }}
              className="ml-auto min-h-11 rounded-lg px-2 text-xs font-bold text-[var(--action)] hover:bg-[var(--raised)]"
            >
              {selectedAnchor === null ? "เลือกกิ่งบนต้นไม้" : "เปลี่ยนกิ่ง"}
            </button>
          )}
          <button
            ref={drawerCloseRef}
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              drawerTriggerRef.current?.focus({ preventScroll: true });
            }}
            aria-label="พับแผงกิจกรรม"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[var(--action)] hover:bg-[var(--raised)]"
          >
            {compact ? <X className="h-5 w-5" aria-hidden="true" /> : <ChevronLeft className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-4">
          {growth && (
            <div
              data-growth-panel="true"
              className="mb-3 rounded-xl border border-[var(--border)] bg-[var(--raised)]/90 p-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-[var(--action)]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  ต้นไม้ระดับ {growth.level}/6
                </span>
                <span className="text-[var(--muted)]">
                  {growth.occupiedAnchors}/{growth.capacity} กิ่ง · {growth.totalHangs} คำอวยพร
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-[var(--text)]">{growthStage.title}</p>
              <div
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--night)]"
                role="progressbar"
                aria-label="ความคืบหน้าการเติบโตของต้นคริสต์มาส"
                aria-valuenow={growthPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-[var(--action)] transition-all duration-500"
                  style={{ width: `${growthPct}%` }}
                />
              </div>
            </div>
          )}

          <div className="mb-4 grid grid-cols-2 border-b border-[var(--border)]">
            <button
              type="button"
              onClick={() => setMode("decorate")}
              aria-pressed={mode !== "community"}
              className={`min-h-11 border-b-2 text-sm font-bold transition ${
                mode !== "community"
                  ? "border-[var(--action)] text-[var(--action)]"
                  : "border-transparent text-[var(--muted)]"
              }`}
            >
              ประดับต้นไม้
            </button>
            <button
              type="button"
              onClick={() => setMode("community")}
              aria-pressed={mode === "community"}
              className={`min-h-11 border-b-2 text-sm font-bold transition ${
                mode === "community"
                  ? "border-[var(--action)] text-[var(--action)]"
                  : "border-transparent text-[var(--muted)]"
              }`}
            >
              คำอวยพร{growth ? ` (${growth.totalHangs})` : ""}
            </button>
          </div>

          {mode === "community" ? (
            <div className="flex flex-1 flex-col gap-3">
              <h3 className="text-lg font-bold">คำอวยพรใน{location.nameTh}</h3>
              <CommunityWishes key={location.id} locationId={location.id} />
              <Link href="/locations" className="text-sm text-[var(--action)]">เลือกพื้นที่อื่น</Link>
              <button
                type="button"
                onClick={() => setMode("decorate")}
                className="mt-auto min-h-12 w-full rounded-xl bg-[var(--action)] font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
              >
                ประดับต้นคริสต์มาส
              </button>
            </div>
          ) : (
            <form onSubmit={handleHang} className="flex flex-col gap-3">
              <h3 className="text-lg font-bold">ประดับต้นไม้</h3>
              {treeError && !isOffline && (
                <p className="text-sm text-[var(--error)]" role="status">
                  {treeError}{" "}
                  <button type="button" onClick={retryTree} className="underline">โหลดต้นไม้อีกครั้ง</button>
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                {ORNAMENTS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    disabled={saving}
                    onClick={() => setSelectedOrnament(o.id)}
                    aria-pressed={selectedOrnament === o.id}
                    className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-xs font-semibold transition ${
                      selectedOrnament === o.id
                        ? "border-[var(--action)] bg-[#2b4b3c] text-[var(--action)]"
                        : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        backgroundImage: "url(/assets/ui/ornaments.webp)",
                        backgroundSize: "200% 200%",
                        backgroundPosition: o.pos,
                      }}
                      className="h-12 w-12"
                    />
                    <span>{o.label}</span>
                  </button>
                ))}
              </div>

              <p className="text-xs font-semibold text-[var(--action-hover)]">
                {selectedAnchor === null
                  ? `แตะจุดแขวนบนกิ่งไม้ในภาพ (${anchors.length} จุด)`
                  : `เลือกกิ่งที่ ${selectedAnchor + 1} แล้ว`}
              </p>
              {isTreeFull && (
                <p className="rounded-lg border border-[var(--action)]/40 bg-[var(--night)]/75 px-3 py-2 text-xs leading-relaxed text-[var(--muted)]">
                  กิ่งบนต้นไม้เต็ม 100% แล้ว แต่ยังแขวนเพิ่มได้ทุกกิ่ง ของที่คุณแขวนจะแสดงทันที และคำอวยพรทั้งหมดอ่านย้อนหลังได้ในชุมชนคำอวยพร
                </p>
              )}
              {selectedWish && (
                <button type="button" onClick={() => setActiveWish(selectedWish)} className="min-h-10 self-start text-sm text-[var(--action)] underline">
                  อ่านคำอวยพรที่กิ่งนี้
                </button>
              )}

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>
                  ชื่อผู้ส่ง <span className="font-normal text-[var(--muted)]">(ไม่บังคับ)</span>
                </span>
                <input
                  type="text"
                  disabled={saving}
                  maxLength={40}
                  value={sender}
                  onChange={(e) => setSender(e.target.value)}
                  placeholder="ใส่ชื่อของคุณ หรือเว้นว่างไว้"
                  className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-3 text-sm font-normal text-[var(--text)]"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span className="flex justify-between">
                  <span>คำอวยพร</span>
                  <span className="font-normal text-[var(--muted)]">{text.length}/140</span>
                </span>
                <textarea
                  rows={3}
                  disabled={saving}
                  maxLength={140}
                  required
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="เขียนคำอวยพรของคุณ…"
                  className="rounded-xl border border-[var(--border)] bg-[var(--night)] p-3 text-sm font-normal text-[var(--text)]"
                />
              </label>

              {saveError && <p role="alert" className="text-sm text-[var(--error)]">{saveError}</p>}
              <button
                type="submit"
                disabled={saving || selectedAnchor === null || !text.trim()}
                className="min-h-12 w-full rounded-xl bg-[var(--action)] font-bold text-[var(--action-ink)] transition hover:bg-[var(--action-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "กำลังแขวน…" : saveError ? "ลองแขวนอีกครั้ง" : "แขวนคำอวยพร"}
              </button>
            </form>
          )}
        </div>
      </aside>

      {/* Wish reader modal */}
      {activeWish && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveWish(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="wish-modal-title"
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 id="wish-modal-title" className="text-lg font-bold text-[var(--text)]">
                คำอวยพร
              </h3>
              <button
                type="button"
                onClick={() => setActiveWish(null)}
                aria-label="ปิด"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--raised)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {activeWish.sender && (
              <p className="mt-2 text-sm font-semibold text-[var(--action)]">
                จาก {activeWish.sender}
              </p>
            )}
            <p className="mt-2 whitespace-pre-wrap text-base leading-relaxed text-[var(--text)]">
              {activeWish.text}
            </p>
          </div>
        </div>
      )}

      {notice && (
        <p
          role="status"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] shadow-xl"
        >
          {notice}
        </p>
      )}
    </div>
  );
}
