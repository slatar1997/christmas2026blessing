"use client";

import { RetentionNotice, useFestivalPhase } from "@/components/ui/FestivalRetention";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, LockKeyhole, Sparkles, Users, WifiOff, X } from "lucide-react";
import type { FestivalLocation } from "@/config/locations";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { getTreeAnchors, TREE_ANCHOR_COUNT, type TreeAnchor } from "@/config/tree";
import { TreeProgress } from "@/features/community/TreeProgress";
import { MyWishes } from "@/features/community/MyWishes";
import { OrnamentPicker } from "@/features/community/OrnamentPicker";
import { OrnamentArt } from "@/features/community/OrnamentArt";
import { getOrnamentVariant, ORNAMENT_COLORS } from "@/features/community/ornaments";
import { WishActivity } from "@/features/community/WishActivity";
import { CommunityWishes } from "@/features/community/CommunityWishes";
import { TreeGrowthOverlay } from "@/features/community/TreeGrowthOverlay";
import { useCommunityTree } from "@/features/community/useCommunityTree";
import type { PublicWish } from "@/features/community/wishes";
import { submitWish, type QueuedWishPayload } from "@/lib/client/offlineOutbox";
import { useWishDraft } from "@/lib/client/wishDraft";
import { ANCHOR_TARGET_SIZE, frameSmartCover, getAnchorHitAreas, getSceneVariants } from "./sceneFraming";
import placement from "./ornament-placement.module.css";
import { SceneSettings } from "./SceneSettings";
import { ScenePhotoTools } from "./ScenePhotoTools";
import { useScenePreferences } from "./useScenePreferences";
import { SNOW_BUDGET } from "./scenePreferences";
import surface from "./scene-surface.module.css";
import effects from "./ornament-effects.module.css";
import { OrnamentBurst, OrnamentSparkles } from "./ornamentEffects";
import { OrnamentWishPreview, useOrnamentWishPreview } from "./OrnamentWishPreview";

const CONNECTION_LABELS = {
  connecting: ["กำลังเชื่อมต่อ", "Connecting"],
  connected: ["เชื่อมต่อแล้ว", "Connected"],
  offline: ["ออฟไลน์", "Offline"],
  reconnecting: ["กำลังเชื่อมต่อใหม่", "Reconnecting"],
  unavailable: ["อัปเดตสดไม่พร้อม", "Realtime unavailable"],
} as const;

const SNOW_SEEDS = Array.from({ length: 60 }, (_, i) => ({
  left: `${(i * 29 + 5) % 96}%`,
  size: `${i % 3 === 0 ? 4 : 2.5}px`,
  dur: `${7 + (i % 6) * 1.6}s`,
  del: `${-(i % 9) * 0.9}s`,
  opacity: i % 3 === 0 ? 0.8 : 0.5,
}));

type AnchorConfig = { cap: number; images: Record<string, TreeAnchor[]> };

const MIN_ORNAMENT_PX = 28;
const MAX_ORNAMENT_PX = 52;

export function SceneExperience({
  location,
  anchorConfig,
  header,
  initialMode = "scene",
  sharedWishId,
}: {
  location: FestivalLocation;
  anchorConfig: AnchorConfig;
  header: ReactNode;
  initialMode?: "scene" | "decorate" | "community";
  sharedWishId?: string;
}) {
  const shell = useRef<HTMLDivElement>(null);
  const exitPhotoButton = useRef<HTMLButtonElement>(null);
  const photoOrigin = useRef<HTMLElement | null>(null);
  const fullscreenBusy = useRef(false);
  const [fullscreen, setFullscreen] = useState<"native" | "immersive" | null>(null);
  const [photo, setPhoto] = useState(false);
  const controls = useScenePreferences();

  const exitPhoto = useCallback(() => {
    setPhoto(false);
    window.requestAnimationFrame(() => photoOrigin.current?.focus({ preventScroll: true }));
  }, []);

  function openPhoto() {
    photoOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPhoto(true);
  }

  useEffect(() => {
    function synchronizeFullscreen() {
      const active = document.fullscreenElement === shell.current && shell.current !== null;
      setFullscreen(previous => active ? "native" : previous === "native" ? null : previous);
    }
    document.addEventListener("fullscreenchange", synchronizeFullscreen);
    return () => document.removeEventListener("fullscreenchange", synchronizeFullscreen);
  }, []);

  useEffect(() => {
    if (!photo && !fullscreen) return;
    if (photo) exitPhotoButton.current?.focus({ preventScroll: true });
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (!photo && fullscreen === "immersive" && document.activeElement?.closest("[data-settings-panel]")) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (photo) {
        exitPhoto();
      } else if (fullscreen === "native" && document.fullscreenElement === shell.current) {
        void document.exitFullscreen().catch(() => {});
      } else {
        setFullscreen(null);
      }
    }
    window.addEventListener("keydown", escape, true);
    return () => window.removeEventListener("keydown", escape, true);
  }, [exitPhoto, fullscreen, photo]);

  async function toggleFullscreen() {
    if (!shell.current || fullscreenBusy.current) return;
    if (fullscreen === "immersive") {
      setFullscreen(null);
      return;
    }
    const target = shell.current;
    fullscreenBusy.current = true;
    try {
      if (document.fullscreenElement === target) {
        await document.exitFullscreen();
      } else if (typeof target.requestFullscreen === "function" && document.fullscreenEnabled !== false) {
        await target.requestFullscreen();
      } else {
        setFullscreen("immersive");
      }
    } catch {
      if (target.isConnected && document.fullscreenElement !== target) setFullscreen("immersive");
    } finally {
      fullscreenBusy.current = false;
    }
  }

  return <div ref={shell} data-scene-shell data-photo-mode={photo}
    data-scene-quality={controls.quality} data-scene-paused={controls.hidden || undefined}
    data-scene-fullscreen={fullscreen ?? undefined}
    className={surface.shell + " h-dvh overflow-clip bg-[var(--night)] " + (fullscreen === "immersive" ? "fixed inset-0 z-[100]" : "relative")}>
    <div className="absolute inset-x-0 top-0 z-40" hidden={photo || fullscreen === "immersive"}>{header}</div>
    <SceneExperienceStage key={location.id} location={location} anchorConfig={anchorConfig} initialMode={initialMode}
      sharedWishId={sharedWishId} controls={controls} fullscreen={fullscreen} onFullscreen={() => void toggleFullscreen()}
      photo={photo} onPhoto={openPhoto} />
    {photo && <ScenePhotoTools scene={shell} locationId={location.id} exitRef={exitPhotoButton} onExit={exitPhoto} />}
  </div>;
}

function SceneExperienceStage({
  location,
  anchorConfig,
  initialMode,
  sharedWishId,
  controls,
  fullscreen,
  onFullscreen,
  photo,
  onPhoto,
}: {
  location: FestivalLocation;
  anchorConfig: AnchorConfig;
  initialMode: "scene" | "decorate" | "community";
  sharedWishId?: string;
  controls: ReturnType<typeof useScenePreferences>;
  fullscreen: "native" | "immersive" | null;
  onFullscreen: () => void;
  photo: boolean;
  onPhoto: () => void;
}) {
  const branchPoints = getTreeAnchors(location);
  const { preferences, save, reducedMotion, quality } = controls;
  const snowCount = reducedMotion ? 0 : SNOW_BUDGET[quality][preferences.snow];
  const occlusionClipId = useId();
  const viewportRef = useRef<HTMLElement | null>(null);
  const drawerTriggerRef = useRef<HTMLButtonElement | null>(null);
  const drawerCloseRef = useRef<HTMLButtonElement | null>(null);
  const firstAnchorRef = useRef<HTMLButtonElement | null>(null);
  const storyRef = useRef<HTMLDivElement | null>(null);
  const drawerId = useId();
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [storyHeight, setStoryHeight] = useState(0);
  const [requestedMode, setMode] = useState<"scene" | "decorate" | "community" | "mine">(initialMode);
  const canDecorate = useFestivalPhase() === "active";
  const mode = !canDecorate && requestedMode === "decorate" ? "community" : requestedMode;
  const [drawerOpen, setDrawerOpen] = useState(initialMode !== "scene");
  const { draft, update: updateDraft, clear: clearDraft } = useWishDraft(location.id);
  const { anchorIndex: selectedAnchor, ornamentType: selectedOrnament, senderName: sender, message: text } = draft;
  const [saving, setSaving] = useState(false);
  const [activeBranch, setActiveBranch] = useState<number | null>(null);
  const [readerWish, setReaderWish] = useState<PublicWish>();
  const [preview, setPreview] = useState<PublicWish | null>(null);
  const [shareStatus, setShareStatus] = useState("");
  const [notice, setNotice] = useState("");
  const [saveError, setSaveError] = useState("");
  const inFlight = useRef(false);
  const { growth, branchCounts, hangingWish, levelUp, celebration, preferWish, wishByAnchor: publicByAnchor, isOffline, onlineCount, treeError, confirmWish, retryTree, readerSignal, unreadBranches, markBranchRead, connection, pendingCount, queueLimited, rejectedDraft, dismissRejectedDraft } =
    useCommunityTree(location.id, anchorConfig.cap, canDecorate);
  const tooltipId = useId();
  const hover = useOrnamentWishPreview(!photo && !controls.hidden && mode !== "decorate" && activeBranch === null);
  const updateReaderPreview = useCallback((wish: PublicWish | null) => {
    setPreview(wish);
    if (wish) preferWish(wish);
  }, [preferWish]);

  const openWish = useCallback((wish: PublicWish, locate: boolean) => {
    if (wish.anchor_index < 0 || wish.anchor_index >= anchorConfig.cap) return;
    setShareStatus("");
    setReaderWish(wish);
    setPreview(locate ? wish : null);
    setActiveBranch(wish.anchor_index);
    markBranchRead(wish.anchor_index);
    if (locate) {
      setMode("scene");
      setDrawerOpen(false);
    }
  }, [anchorConfig.cap, markBranchRead]);

  const wishByAnchor = useMemo(() => {
    if (photo) return new Map([...publicByAnchor].filter(([, wish]) => Boolean(wish.source)));
    if (!preview && !hangingWish) return publicByAnchor;
    const ornaments = new Map(publicByAnchor);
    for (const wish of [hangingWish, preview]) {
      if (!wish) continue;
      ornaments.set(wish.anchor_index, {
        id: wish.id, anchor: wish.anchor_index, ornament: wish.ornament_type,
        text: wish.message, sender: wish.sender_name ?? undefined, source: wish,
      });
    }
    return ornaments;
  }, [hangingWish, photo, preview, publicByAnchor]);
  const hoveredAnchor = hover.target ? Number(hover.target.dataset.treeAnchor) : -1;
  const hoveredWish = wishByAnchor.get(hoveredAnchor);
  const tooltipWish = hoveredWish?.id === publicByAnchor.get(hoveredAnchor)?.id ? hoveredWish?.source : undefined;
  const liveActivity = !photo && !controls.hidden && connection === "connected" ? celebration : null;
  const latestWish = liveActivity?.wishes.length === 1 ? liveActivity.wishes[0] : undefined;
  const latestOrnament = getOrnamentVariant(latestWish?.ornament_type);
  const latestColor = latestOrnament?.color ? ORNAMENT_COLORS[latestOrnament.color] : undefined;

  useEffect(() => {
    if (sharedWishId === undefined) return;
    const abort = new AbortController();
    const query = new URLSearchParams({ view: "wish", id: sharedWishId, locationId: location.id });
    async function openSharedWish() {
      setShareStatus("กำลังเปิดคำอวยพร · Opening wish");
      try {
        const response = await fetch("/api/wishes?" + query, { cache: "no-store", signal: abort.signal });
        if (!response.ok) throw new Error();
        const { wish }: { wish: PublicWish } = await response.json();
        if (!abort.signal.aborted) openWish(wish, true);
      } catch {
        if (!abort.signal.aborted) setShareStatus("คำอวยพรนี้ไม่พร้อมใช้งาน · Wish unavailable");
      }
    }
    queueMicrotask(() => { if (!abort.signal.aborted) void openSharedWish(); });
    return () => abort.abort();
  }, [location.id, openWish, sharedWishId]);

  function dismissReader() {
    setReaderWish(undefined);
    setActiveBranch(null);
    setPreview(null);
    if (activeBranch !== null) {
      const anchor = activeBranch;
      window.requestAnimationFrame(() => {
        const target = viewportRef.current?.querySelector<HTMLButtonElement>('[data-tree-anchor="' + anchor + '"]');
        (target ?? drawerTriggerRef.current)?.focus({ preventScroll: true });
      });
    }
  }

  function recoverDraft(wish: QueuedWishPayload) {
    updateDraft({ senderName: wish.senderName ?? "", message: wish.message, anchorIndex: wish.anchorIndex, ornamentType: wish.ornamentType });
    setSaveError("");
    setMode("decorate");
  }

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
    if (activeBranch !== null || !drawerOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog[open]")) return;
      setDrawerOpen(false);
      drawerTriggerRef.current?.focus();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeBranch, drawerOpen]);

  useEffect(() => {
    if (drawerOpen) drawerCloseRef.current?.focus({ preventScroll: true });
  }, [drawerOpen]);

  const variants = useMemo(() => getSceneVariants(location), [location]);
  const rendering = useMemo(() => frameSmartCover(variants, viewport), [variants, viewport]);
  const variant = rendering?.variant;
  const frame = rendering?.frame;
  const sceneImage = variant?.image ?? "";
  const aspect = variant?.aspect ?? 1;
  const treeBounds = variant?.treeBounds ?? variants[0]?.treeBounds ?? [0, 0, 0, 0];
  const [treeLeft, treeTop, treeWidth, treeHeight] = treeBounds;
  const anchors = useMemo(() => [
    ...(variant?.anchors ?? branchPoints),
    ...(anchorConfig.images[sceneImage] ?? []),
  ].slice(0, anchorConfig.cap).map(([x, y]) => [treeLeft + x * treeWidth, treeTop + y * treeHeight]),
  [variant, branchPoints, anchorConfig, sceneImage, treeLeft, treeTop, treeWidth, treeHeight]);
  const unlocked = Math.min(growth?.capacity ?? TREE_ANCHOR_COUNT, anchors.length);
  const usableSelection = selectedAnchor !== null && selectedAnchor < unlocked;
  const lockedOccupied = anchors.filter((_, index) => index >= unlocked && publicByAnchor.has(index)).length;
  const interactive = useMemo(() => anchors.flatMap((point, index) =>
    (!photo && mode === "decorate" && index < unlocked) || wishByAnchor.has(index) ? [{ point, index }] : []),
  [anchors, mode, photo, unlocked, wishByAnchor]);
  const anchorHitAreas = useMemo(() => {
    if (!frame || photo) return new Map<number, string | undefined>();
    const clips = getAnchorHitAreas(interactive.map(({ point }) => point), frame);
    return new Map(interactive.map(({ index }, order) => [index, clips[order]]));
  }, [frame, interactive, photo]);
  const imageSizes = frame ? `${Math.ceil(frame.width)}px` : "100vw";
  const sidebarWidth = rendering && frame ? Math.floor(Math.min(336, rendering.protectedTree.x - 32, viewport.width - 32)) : 0;
  const compact = viewport.width < 768 || viewport.height < 440 || sidebarWidth < 240;
  const compactSideWidth = viewport.width > viewport.height && sidebarWidth >= 240 ? sidebarWidth : undefined;
  const lowestAnchor = Math.max(...anchors.filter((_, index) => index < unlocked || wishByAnchor.has(index)).map(([, y]) => y));
  const anchorBottom = frame ? frame.y + (lowestAnchor / 100) * frame.height + ANCHOR_TARGET_SIZE / 2 : 0;
  const sheetSpace = viewport.height - anchorBottom - 16;
  const compactLimit = compactSideWidth
    ? viewport.height * 0.55
    : Math.min(viewport.height * 0.48, Math.max(120, sheetSpace));
  const compactMaxHeight = mode === "scene"
    ? Math.min(compactLimit, Math.max(80, viewport.height - storyHeight - 160))
    : compactLimit;
  const compactStoryBottom = drawerOpen ? `calc(${compactMaxHeight + 48}px + env(safe-area-inset-bottom))` : undefined;

  const ornamentWidthPct = Math.max(3.6, Math.min(7.2, treeWidth * (variant?.kind === "portrait" ? 0.145 : 0.105)));
  const ornamentWidths = useMemo(() => {
    if (!frame) return anchors.map(() => MIN_ORNAMENT_PX);
    const preferred = Math.min(MAX_ORNAMENT_PX, Math.max(MIN_ORNAMENT_PX, (ornamentWidthPct / 100) * frame.width));
    return anchors.map(([x, y], index) => {
      const nearest = interactive.reduce((distance, { point: [otherX, otherY], index: otherIndex }) => otherIndex === index ? distance :
        Math.min(distance, Math.hypot((x - otherX) * frame.width / 100, (y - otherY) * frame.height / 100)), Infinity);
      return Math.min(preferred, Math.max(11, nearest * .88));
    });
  }, [anchors, frame, interactive, ornamentWidthPct]);
  const growthLevel = growth?.level ?? 1;
  const occludedAnchors = anchors
    .map(([x, y], index) => {
      const hasOrnament = (!photo && mode === "decorate" && usableSelection && selectedAnchor === index) || wishByAnchor.has(index);
      return hasOrnament ? { index, x, y } : null;
    })
    .filter((entry): entry is { index: number; x: number; y: number } => entry !== null);

  const selectedWish = selectedAnchor === null ? undefined : wishByAnchor.get(selectedAnchor);

  function chooseBranch(index: number) {
    hover.close();
    const wish = wishByAnchor.get(index);
    if (mode === "decorate" && index < unlocked) {
      updateDraft({ anchorIndex: index });
      setSaveError("");
      setDrawerOpen(true);
    } else if (wish) {
      markBranchRead(index);
      setReaderWish(wish.source);
      setPreview(wish.source ?? null);
      setActiveBranch(index);
    }
  }

  async function handleHang(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (selectedAnchor === null || !usableSelection || !trimmed || inFlight.current) return;

    inFlight.current = true;
    setSaving(true);
    setSaveError("");
    try {
      const result = await submitWish({
        locationId: location.id,
        anchorIndex: selectedAnchor,
        ornamentType: selectedOrnament,
        senderName: sender.trim() || null,
        message: trimmed,
        draftRevision: draft.revision,
      });
      if (result.state === "failed") {
        setSaveError(result.error ?? "ส่งคำอวยพรไม่สำเร็จ · Submission failed");
        return;
      }
      if (result.state === "sent") {
        clearDraft(draft.revision);
        confirmWish(result.wish);
        setNotice("แขวนคำอวยพรแล้ว · Wish submitted");
      } else if (result.state === "rate_limited") {
        setNotice("ส่งถี่เกินไป รอส่งใหม่ · Rate limited");
      } else {
        setNotice("คำอวยพรรอส่ง · Submission pending");
      }
      setMode("scene");
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="absolute inset-0 overflow-clip bg-[var(--night)]">
      {/* Main 2D/2.5D Photorealistic Stage */}
      <section
        ref={viewportRef}
        data-scene-viewport
        onPointerDown={hover.close}
        aria-label={`ฉาก ${location.nameTh}`}
        className="absolute inset-0 overflow-hidden bg-gradient-to-b from-[#254b75] via-[#283d3c] to-[#392f2c] [container-type:size]"
      >
        {frame && <div
          data-scene-frame
          data-scene-fit={rendering.coverage >= 0.9999 ? "cover" : "protected-fallback"}
          data-scene-variant={variant?.kind}
          className="absolute"
          style={{ left: frame.x, top: frame.y, width: frame.width, height: frame.height }}
        >
          <Image unoptimized
            src={sceneImage}
            data-photo-background
            alt={`ต้นคริสต์มาสในฉาก ${location.nameTh}`}
            fill
            sizes={imageSizes}
            loading="eager"
            fetchPriority="high"
            className="object-contain"
          />

          {/* Progressive Community Tree Growth lights & L6 celebration (aligned to treeBounds) */}
          <TreeGrowthOverlay level={growthLevel} treeBounds={treeBounds} quality={quality} lights={preferences.lights} sparkles={preferences.sparkles} />

          {/* Visual ornaments layer (proportional to tree size, hanging from branch anchors) */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {anchors.map(([x, y], index) => {
              const wish = wishByAnchor.get(index);
              const isSelected = !photo && mode === "decorate" && usableSelection && selectedAnchor === index;
              const ornamentId = isSelected ? selectedOrnament : wish?.ornament;
              const ornamentMeta = getOrnamentVariant(ornamentId);
              if (!ornamentMeta || !ornamentId) return null;
              const confirmed = !photo && !isSelected && Boolean(hangingWish && wish?.id === hangingWish.id);
              const publicOrnament = !isSelected && Boolean(wish?.source && (confirmed || publicByAnchor.get(index)?.id === wish.id));
              const [hookX, hookY] = ornamentMeta.attachment.map(percent => percent + "%");

              return (
                <div
                  key={"ornament-" + index + (confirmed ? "-" + hangingWish?.id : "")}
                  data-ornament-display={ornamentId}
                  data-ornament-branch={index}
                  data-photo-public={photo && wish?.source ? "true" : undefined}
                  data-hanging-confirmed={confirmed || undefined}
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    width: ornamentWidths[index],
                    transform: "translate(-" + hookX + ", -" + hookY + ")",
                  }}
                  className={placement.ornament + (isSelected ? " " + placement.preview : "") + (confirmed ? " " + placement.confirmed : "")}
                >
                  <span data-photo-hanger className={placement.hanger} style={{ left: hookX, top: hookY }} />
                  {publicOrnament && preferences.sparkles && <OrnamentSparkles anchor={index} quality={quality} reducedMotion={reducedMotion} />}
                  {confirmed && <span className={placement.sparkle} />}
                  <div data-photo-art className={placement.artwork} style={{ transformOrigin: hookX + " " + hookY }}>
                    <OrnamentArt value={ornamentId} />
                  </div>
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
                      const proportionalWidth = frame.width > 0 ? ornamentWidths[index] / frame.width : 0;
                      const cy = Math.max(0, y / 100 - proportionalWidth * 0.12 * aspect);
                      const rx = proportionalWidth * 0.44;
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
                <Image unoptimized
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

          {preferences.sparkles && liveActivity && anchors[liveActivity.anchor] && (
            <span key={liveActivity.key} data-ornament-burst={liveActivity.anchor} className="pointer-events-none absolute size-11 -translate-x-1/2 -translate-y-1/2"
              style={{ left: anchors[liveActivity.anchor][0] + "%", top: anchors[liveActivity.anchor][1] + "%" }}>
              <OrnamentBurst quality={quality} reducedMotion={reducedMotion} />
            </span>
          )}

          {!photo && levelUp && mode !== "decorate" && <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {anchors.slice(levelUp.fromCapacity, levelUp.toCapacity).map(([x, y], offset) => (
              <span key={levelUp.fromCapacity + offset} data-branch-unlocked="true"
                className="absolute size-10 -translate-x-1/2 -translate-y-1/2"
                style={{ left: x + "%", top: y + "%" }}>
                <span className={placement.unlocked} />
              </span>
            ))}
          </div>}

          {/* Interactive branch anchors (accessible hit targets & decorate-mode selectors) */}
          {!photo && <div className="pointer-events-none absolute inset-0">
            {mode === "decorate" && anchors.slice(unlocked, unlocked + 4).map(([x, y], offset) => (
              wishByAnchor.has(unlocked + offset) ? null :
              <LockKeyhole key={unlocked + offset} aria-hidden="true"
                className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#ae9569] bg-[#101b2e] p-0.5 text-[#e2c895]"
                style={{ left: `${x}%`, top: `${y}%` }} />
            ))}
            {interactive.map(({ point: [x, y], index }) => {
              const wish = wishByAnchor.get(index);
              const locked = index >= unlocked;
              const isSelected = mode === "decorate" && !locked && selectedAnchor === index;
              const newlyUnlocked = levelUp && index >= levelUp.fromCapacity && index < levelUp.toCapacity;
              const count = branchCounts ? branchCounts[index] ?? 0 : null;
              const branchSummary = count !== null ? (count ? count + " คำอวยพร · " + count + " wishes" : "กิ่งว่าง · Empty branch") :
                wish ? "มีคำอวยพร · Occupied" : "กิ่งว่าง · Empty branch";
              const action = mode === "decorate" && !locked ? "เลือกกิ่งที่ " : "อ่านคำอวยพร กิ่งที่ ";
              const lockedLabel = locked ? " · ล็อกการแขวน อ่านได้ · Read only" : "";

              return (
                <button
                  key={index}
                  ref={index === 0 ? firstAnchorRef : undefined}
                  data-tree-anchor={index}
                  data-branch-state={locked ? "locked-occupied" : isSelected ? "preview" : wish || count ? "occupied" : "empty"}
                  data-branch-unlocked={newlyUnlocked ? "true" : undefined}
                  aria-pressed={mode === "decorate" && !locked ? isSelected : undefined}
                  aria-describedby={tooltipWish && hoveredAnchor === index ? tooltipId : undefined}
                  title={wish?.source && mode !== "decorate" ? undefined : "กิ่ง " + (index + 1) + " · " + branchSummary + lockedLabel}
                  data-previewed-ornament={preview?.anchor_index === index ? preview.id : undefined}
                  type="button"
                  disabled={mode === "decorate" && saving}
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    width: ANCHOR_TARGET_SIZE,
                    height: ANCHOR_TARGET_SIZE,
                  }}
                  aria-label={action + (index + 1) + " · " + branchSummary + lockedLabel + (unreadBranches.has(index) ? " · มีคำอวยพรใหม่" : "")}
                  onClick={() => chooseBranch(index)}
                  onPointerEnter={event => {
                    if (wish?.source && event.pointerType === "mouse" && event.buttons === 0) hover.open(event.currentTarget, 175);
                  }}
                  onPointerLeave={event => hover.leave(event.currentTarget)}
                  onFocus={event => { if (wish?.source && event.currentTarget.matches(":focus-visible")) hover.open(event.currentTarget); }}
                  onBlur={event => hover.leave(event.currentTarget)}
                  className="group absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-auto absolute inset-0 rounded-full"
                    style={{ clipPath: anchorHitAreas.get(index) }}
                  />
                  {newlyUnlocked && <span key={"unlock-" + levelUp.level} aria-hidden="true" className={placement.unlocked} />}
                  {locked && mode === "decorate" && <LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#ceb676] bg-[var(--night)] p-0.5 text-[#ffe3aa]" />}
                  {preview?.anchor_index === index && <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full border-2 border-[var(--action)] shadow-[0_0_18px_var(--action)]" />}
                  {unreadBranches.has(index) && (
                    <span className="pointer-events-none absolute right-1 top-1 size-3 rounded-full border border-[var(--night)] bg-[var(--action)]" aria-hidden="true" />
                  )}
                  {mode === "decorate" && !locked && (
                    <span aria-hidden="true"
                      className={`pointer-events-none absolute left-1/2 top-1/2 grid size-4 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 sm:size-5 border-[#f4d798] text-[10px] font-bold leading-none shadow-[0_0_0_1.5px_#101b2e,0_0_8px_#ffd98570] motion-safe:transition-transform group-hover:scale-110 group-focus-visible:scale-110 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-white ${isSelected
                        ? "bg-[#f4d798] text-[#101b2e]"
                        : wish || count ? "bg-[#624121] text-[#fff2ce]" : "bg-[#101b2e] text-[#f4d798]"}`}>
                      {isSelected ? "✓" : wish || count ? <span className="size-1.5 rounded-full bg-current" /> : "+"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>}
        </div>}

        {/* Snow atmosphere */}
        {snowCount > 0 && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {SNOW_SEEDS.slice(0, snowCount).map((s, idx) => (
              <span
                key={idx}
                data-photo-effect="snow"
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

        {/* Story overlay in scene mode */}
        {mode === "scene" && (
          <div
            hidden={photo}
            ref={storyRef}
            data-scene-story
            className={`pointer-events-none absolute left-4 z-10 max-w-[calc(100%-2rem)] sm:left-10 sm:max-w-md ${compact ? "bottom-[calc(env(safe-area-inset-bottom)+6.25rem)]" : "bottom-16"}`}
            style={compact && drawerOpen ? { bottom: compactStoryBottom } : undefined}
          >
            <p className="mb-1 text-sm font-medium text-[var(--action-hover)]">
              {location.landmark}
            </p>
            <h2
              lang="en"
              className={`font-display font-bold leading-[0.95] [overflow-wrap:anywhere] text-[var(--text)] drop-shadow-[0_4px_24px_rgba(8,21,18,0.85)] ${compact && viewport.height < 540 ? "text-3xl" : "text-5xl sm:text-7xl"}`}
            >
              Christmas
              <br />
              in {location.nameEn}
            </h2>
            <p className="mt-2 text-sm leading-snug text-[var(--text)]/90 sm:mt-3">
              ฝากคำอวยพรบนกิ่งไม้ในคืนคริสต์มาส
            </p>
            {canDecorate && <div className="pointer-events-auto mt-4 flex flex-wrap gap-2.5">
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
            </div>}
          </div>
        )}
      </section>

      {/* Single-row top controls */}
      <div
        data-scene-controls
        hidden={photo}
        className="pointer-events-none absolute inset-x-3 top-[4.25rem] z-[35] flex items-center justify-between gap-2 sm:inset-x-5 sm:top-[4.5rem] [&_a]:pointer-events-auto [&_button]:pointer-events-auto"
      >
        <div className="flex items-center gap-2">
          {mode === "decorate" ? (
            <button
              type="button"
              onClick={() => setMode("scene")}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--action)]/60 bg-[var(--night)]/90 px-4 text-sm font-bold text-[var(--action)] backdrop-blur-md hover:bg-[var(--raised)]"
            >
              ← กลับฉากเต็ม
            </button>
          ) : (
            <Link
              href="/locations"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--night)]/90 px-4 text-sm font-semibold text-[var(--text)] backdrop-blur-md hover:border-[var(--action)]"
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
              className={`hidden min-h-11 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold backdrop-blur-md sm:inline-flex ${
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
          <span title={CONNECTION_LABELS[connection][1]} aria-label={CONNECTION_LABELS[connection].join(" · ")}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--night)]/90 px-2.5 text-xs text-[var(--muted)]">
            {connection === "connected" ? <Users size={15} aria-hidden="true" /> : <WifiOff size={15} aria-hidden="true" />}
            <span>{CONNECTION_LABELS[connection][0]}{onlineCount !== null ? ` · ${onlineCount} เบราว์เซอร์` : ""}</span>
          </span>
          <SceneSettings preferences={preferences} quality={quality} onSave={save} fullscreen={fullscreen}
            onFullscreen={onFullscreen} onPhoto={onPhoto} suspended={photo} />
        </div>
      </div>

      <button
        ref={drawerTriggerRef}
        hidden={photo}
        type="button"
        onClick={() => setDrawerOpen(true)}
        aria-expanded={drawerOpen}
        aria-controls={drawerId}
        aria-label="กางแผงกิจกรรม"
        tabIndex={drawerOpen ? -1 : 0}
        className={`absolute z-30 inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--panel)]/85 text-[var(--action)] shadow-lg backdrop-blur-sm hover:bg-[var(--raised)] motion-safe:transition-opacity ${
          compact
            ? `bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] left-3 rounded-full text-xs font-bold ${mode === "decorate" ? "h-12 px-5" : "h-11 px-3"}`
            : `left-0 top-1/2 -translate-y-1/2 rounded-r-xl border-l-0 ${mode === "decorate" ? "h-14 w-[64px]" : "size-11"}`
        } ${drawerOpen ? "pointer-events-none opacity-0" : ""}`}
      >
        <ChevronRight size={mode === "decorate" ? 24 : 20} aria-hidden="true" />
        {compact && <span>กิจกรรม</span>}
      </button>
      <aside
        id={drawerId}
        data-scene-drawer={compact ? "compact" : "sidebar"}
        hidden={photo}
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
          {canDecorate && compact && mode !== "community" && (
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
            className={`flex shrink-0 items-center justify-center rounded-lg text-[var(--action)] hover:bg-[var(--raised)] ${
              mode === "decorate" ? "h-[52px] w-[72px] border border-[var(--action)]/40 bg-[var(--raised)]" : "size-11"
            }`}
          >
            {compact ? <X size={mode === "decorate" ? 25 : 20} aria-hidden="true" /> : <ChevronLeft size={mode === "decorate" ? 25 : 20} aria-hidden="true" />}
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-4">
          {growth && <TreeProgress growth={growth} lockedOccupied={lockedOccupied} />}
          <RetentionNotice />

          <div className="mb-4 grid grid-cols-3 border-b border-[var(--border)]">
            <button
              type="button"
              onClick={() => { setPreview(null); setMode(canDecorate ? "decorate" : "scene"); }}
              aria-pressed={mode === "decorate" || mode === "scene"}
              className={`min-h-11 border-b-2 text-sm font-bold transition ${
                mode === "decorate" || mode === "scene"
                  ? "border-[var(--action)] text-[var(--action)]"
                  : "border-transparent text-[var(--muted)]"
              }`}
            >
              {canDecorate ? "ประดับต้นไม้" : "ดูฉาก · View scene"}
            </button>
            <button
              type="button"
              onClick={() => { setPreview(null); setMode("community"); }}
              aria-pressed={mode === "community"}
              className={`min-h-11 border-b-2 text-sm font-bold transition ${
                mode === "community"
                  ? "border-[var(--action)] text-[var(--action)]"
                  : "border-transparent text-[var(--muted)]"
              }`}
            >
              คำอวยพร{growth ? " (" + growth.totalHangs + ")" : ""}
            </button>
            <button type="button" onClick={() => { setPreview(null); setMode("mine"); }} aria-pressed={mode === "mine"}
              className={"min-h-11 border-b-2 px-1 text-sm font-bold " + (mode === "mine" ? "border-[var(--action)] text-[var(--action)]" : "border-transparent text-[var(--muted)]")}>
              ของฉัน <span className="sr-only">· My Wishes</span>
            </button>
          </div>

          {mode === "mine" ? (
            <MyWishes locationId={location.id} revision={readerSignal.revision} onOpen={openWish} onRecover={recoverDraft} onChange={retryTree} />
          ) : mode === "community" ? (
            <div className="flex flex-1 flex-col gap-3">
              <h3 className="text-lg font-bold">คำอวยพรใน{location.nameTh}</h3>
              <WishActivity locationId={location.id} signal={readerSignal} connection={connection} offline={isOffline} onOpen={wish => openWish(wish, true)} />
              <CommunityWishes key={location.id} locationId={location.id} readerSignal={readerSignal} onPreview={updateReaderPreview} />
              <Link href="/locations" className="text-sm text-[var(--action)]">เลือกพื้นที่อื่น</Link>
              {canDecorate && <button
                type="button"
                onClick={() => setMode("decorate")}
                className="mt-auto min-h-12 w-full rounded-xl bg-[var(--action)] font-bold text-[var(--action-ink)] hover:bg-[var(--action-hover)]"
              >
                ประดับต้นคริสต์มาส
              </button>}
            </div>
          ) : canDecorate ? (
            <form onSubmit={handleHang} className="flex flex-col gap-3">
              <h3 className="text-lg font-bold">ประดับต้นไม้</h3>
              {pendingCount > 0 && <p className="text-xs text-[var(--muted)]">{pendingCount} คำอวยพรรอส่ง · Pending{queueLimited ? " · ถึงขีดจำกัดการส่ง / Rate limited" : ""}</p>}
              {rejectedDraft && (
                <button type="button" className="min-h-11 self-start text-left text-sm text-[var(--action)] underline"
                  onClick={() => {
                    recoverDraft(rejectedDraft);
                    dismissRejectedDraft();
                  }}>
                  เปิดคำอวยพรที่ส่งไม่สำเร็จเพื่อแก้ไข
                </button>
              )}
              {treeError && !isOffline && (
                <p className="text-sm text-[var(--error)]" role="status">
                  {treeError}{" "}
                  <button type="button" onClick={retryTree} className="underline">โหลดต้นไม้อีกครั้ง</button>
                </p>
              )}
              <label className="grid gap-1 text-xs font-semibold">
                เลือกกิ่งจากรายการ · Choose a branch
                <select aria-label="เลือกกิ่งจากรายการ · Choose a branch" value={usableSelection ? selectedAnchor ?? "" : ""}
                  onChange={event => { if (event.target.value) chooseBranch(Number(event.target.value)); }}
                  disabled={saving} className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--night)] px-2 text-sm font-normal">
                  <option value="">เลือกกิ่ง · Select a branch</option>
                  {interactive.map(({ index }) => <option key={index} value={index}>
                    {index + 1}{index >= unlocked ? " · ล็อก อ่านได้ · Read only" : ""}{(branchCounts?.[index] ?? 0) > 0 ? " · " + branchCounts?.[index] + " คำอวยพร" : ""}
                  </option>)}
                </select>
              </label>
              <OrnamentPicker value={selectedOrnament} disabled={saving} onChange={ornamentType => updateDraft({ ornamentType })} />

              <p className="text-xs font-semibold text-[var(--action-hover)]">
                {selectedAnchor === null
                  ? `แตะจุดแขวนบนกิ่งไม้ในภาพ (${unlocked} จุด) · Tap an unlocked branch`
                  : !usableSelection ? "กิ่งในร่างยังล็อกอยู่ เลือกกิ่งอื่นเพื่อแขวน · Choose an unlocked branch"
                  : `ตัวอย่างที่กิ่ง ${selectedAnchor + 1} · Branch preview${branchCounts ? " · " + (branchCounts[selectedAnchor] ?? 0) + " คำอวยพร" : ""}`}
              </p>
              {selectedWish && (
                <button type="button" onClick={() => { if (selectedAnchor !== null) markBranchRead(selectedAnchor); setReaderWish(selectedWish.source); setActiveBranch(selectedAnchor); }} className="min-h-11 self-start text-sm text-[var(--action)] underline">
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
                  onChange={(e) => updateDraft({ senderName: e.target.value })}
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
                  onChange={(e) => updateDraft({ message: e.target.value })}
                  placeholder="เขียนคำอวยพรของคุณ…"
                  className="rounded-xl border border-[var(--border)] bg-[var(--night)] p-3 text-sm font-normal text-[var(--text)]"
                />
              </label>

              {saveError && <p role="alert" className="text-sm text-[var(--error)]">{saveError}</p>}
              <button
                type="submit"
                disabled={saving || !usableSelection || !text.trim()}
                className="min-h-12 w-full rounded-xl bg-[var(--action)] font-bold text-[var(--action-ink)] transition hover:bg-[var(--action-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "กำลังแขวน… · Submitting" : saveError ? "ลองแขวนอีกครั้ง" : "แขวนคำอวยพร"}
              </button>
              {draft.revision && <button type="button" disabled={saving} onClick={() => { clearDraft(draft.revision); setSaveError(""); }}
                className="min-h-11 self-start text-xs text-[var(--muted)] underline">ล้างร่าง · Clear draft</button>}
            </form>
          ) : null}
        </div>
      </aside>

      {/* Wish reader modal */}
      {!photo && activeBranch !== null && (
        <ModalDialog
          aria-labelledby="wish-modal-title"
          onDismiss={dismissReader}
          className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 shadow-2xl backdrop:bg-black/70"
          dismissOnBackdrop
        >
          <div className="flex items-center justify-between">
            <h3 id="wish-modal-title" className="text-lg font-bold text-[var(--text)]">
              คำอวยพรบนกิ่งที่ {activeBranch + 1}
            </h3>
            <button
              type="button"
              onClick={dismissReader}
              aria-label="ปิด"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--raised)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <CommunityWishes key={activeBranch} locationId={location.id} anchorIndex={activeBranch} readerSignal={readerSignal} initialWish={readerWish} onPreview={updateReaderPreview} />
        </ModalDialog>
      )}

      {!photo && shareStatus && <p role="status" className="fixed bottom-4 left-1/2 z-50 max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-xl bg-[var(--panel)] px-4 py-3 text-sm">{shareStatus}</p>}
      {tooltipWish && hover.target && <OrnamentWishPreview id={tooltipId} wish={tooltipWish}
        count={branchCounts?.[hoveredAnchor] ?? 1} anchor={hover.target} />}
      {liveActivity && <div key={liveActivity.key} role="status" data-wish-celebration={liveActivity.wishes.length}
        data-with-level-up={Boolean(levelUp) || undefined}
        className={effects.notice + " flex items-center gap-2 rounded-xl border border-[#edc57b80] bg-[#101c2cf5] px-3 py-2 text-sm text-[#fff4de] shadow-xl"}>
        {latestWish && <span className="size-7 shrink-0"><OrnamentArt value={latestWish.ornament_type} /></span>}
        <p className="min-w-0 break-words">{latestWish
          ? <><strong>{latestWish.sender_name || "ไม่ระบุชื่อ · Anonymous"}</strong> {latestOrnament ? `เพิ่งแขวน${latestOrnament.shape.th}${latestColor ? "สี" + latestColor.th : ""}` : "เพิ่งประดับต้นคริสต์มาส"}</>
          : `${liveActivity.wishes.length} คำอวยพรใหม่บนต้นคริสต์มาส · ${liveActivity.wishes.length} new wishes`}</p>
      </div>}
      {!photo && levelUp && <p role="status" data-level-up={levelUp.level}
        className={"pointer-events-none fixed left-1/2 top-24 z-50 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-xl border border-[var(--action)] bg-[var(--panel)] px-4 py-2 text-center text-sm text-[var(--text)] shadow-xl " + placement.growthToast}>
        <strong>{levelUp.level === 6 ? "ดาวยอดต้นไม้เปล่งประกายเต็มที่ · Max level reached!" :
          "ต้นไม้เติบโตถึงระดับ " + levelUp.level + " · Tree Level " + levelUp.level}</strong>
        {levelUp.toCapacity > levelUp.fromCapacity && <span className="block text-xs">
          ปลดล็อก {levelUp.toCapacity - levelUp.fromCapacity} กิ่ง · {levelUp.toCapacity - levelUp.fromCapacity} new branches unlocked
        </span>}
      </p>}
      {!photo && (notice || hangingWish) && (
        <p
          role="status"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] shadow-xl"
        >
          {notice || "แขวนคำอวยพรแล้ว · Wish submitted"}
        </p>
      )}
    </div>
  );
}
