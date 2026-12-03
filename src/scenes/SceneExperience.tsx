"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Sparkles, Snowflake, Users, WifiOff, X } from "lucide-react";
import type { FestivalLocation } from "@/config/locations";
import { connectSceneRealtime, type SceneRealtimeConnection } from "@/lib/client/realtime";
import { enqueueWishOutbox, flushWishOutbox } from "@/lib/client/offlineOutbox";

interface WishEntry {
  id: string;
  anchor: number;
  ornament: string;
  sender?: string;
  text: string;
}

const ORNAMENTS = [
  { id: "cranberry", label: "ลูกแก้วแดง", pos: "0% 0%" },
  { id: "starlight", label: "ดาวทอง", pos: "100% 0%" },
  { id: "evergreen", label: "แก้วเขียว", pos: "0% 100%" },
  { id: "bell", label: "กระดิ่ง", pos: "100% 100%" },
] as const;

const ANCHORS: Array<[number, number]> = [
  [64, 27], [70, 35], [59.3, 41.7], [65.4, 50.9],
  [75.1, 55.7], [55.4, 63.1], [67.5, 72.4], [75.1, 78.5],
  [67.2, 18.4], [64.7, 36.1], [56.8, 50.6], [72.4, 45.9],
];

// Branch positions within the tree, ordered to keep saved ornament indices stable.
const TREE_ANCHORS: Array<[number, number]> = [
  [0.46, 0.21], [0.62, 0.33], [0.36, 0.39], [0.52, 0.49],
  [0.73, 0.56], [0.26, 0.65], [0.53, 0.76], [0.77, 0.85],
  [0.5, 0.11], [0.49, 0.35], [0.31, 0.52], [0.66, 0.47],
];

const SNOW_SEEDS = Array.from({ length: 36 }, (_, i) => ({
  left: `${(i * 29 + 5) % 96}%`,
  size: `${i % 3 === 0 ? 4 : 2.5}px`,
  dur: `${7 + (i % 6) * 1.6}s`,
  del: `${-(i % 9) * 0.9}s`,
  opacity: i % 3 === 0 ? 0.8 : 0.5,
}));

function loadSavedWishes(key: string): WishEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function SceneExperience({
  location,
  initialMode = "scene",
}: {
  location: FestivalLocation;
  initialMode?: "scene" | "decorate" | "community";
}) {
  const storageKey = `christmas2027-wishes-${location.id}`;
  const [mode, setMode] = useState<"scene" | "decorate" | "community">(initialMode);
  const [drawerOpen, setDrawerOpen] = useState(initialMode !== "scene");
  const [snowOn, setSnowOn] = useState(true);
  const [selectedOrnament, setSelectedOrnament] = useState<string>(ORNAMENTS[0].id);
  const [selectedAnchor, setSelectedAnchor] = useState<number | null>(null);
  const [sender, setSender] = useState("");
  const [text, setText] = useState("");
  const [wishes, setWishes] = useState<WishEntry[]>(() => loadSavedWishes(storageKey));
  const [saving, setSaving] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );
  const [activeWish, setActiveWish] = useState<WishEntry | null>(null);
  const [notice, setNotice] = useState("");
  const realtimeRef = useRef<SceneRealtimeConnection | null>(null);

  useEffect(() => {
    let active = true;

    const loadRemote = () => {
      fetch(`/api/wishes?locationId=${encodeURIComponent(location.id)}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!active || !data?.configured || !Array.isArray(data.wishes)) return;
          const remote: WishEntry[] = data.wishes.map(
            (w: {
              id: string;
              anchor_index: number;
              ornament_type: string;
              sender_name?: string | null;
              message: string;
            }) => ({
              id: w.id,
              anchor: w.anchor_index,
              ornament: w.ornament_type,
              sender: w.sender_name ?? undefined,
              text: w.message,
            })
          );
          setWishes(remote);
        })
        .catch(() => {});
    };

    loadRemote();
    const rt = connectSceneRealtime(`scene:${location.id}`, location.id, {
      onOnlineCount: (count) => {
        if (active) setOnlineCount(count);
      },
      onWishAdded: (incoming) => {
        if (!active) return;
        setWishes((prev) => (prev.some((w) => w.id === incoming.id) ? prev : [incoming, ...prev]));
      },
    });
    realtimeRef.current = rt;

    const onOnline = async () => {
      setIsOffline(false);
      const synced = await flushWishOutbox();
      if (synced > 0) {
        loadRemote();
        setNotice(`ซิงก์คำอวยพรที่ค้างไว้ ${synced} รายการขึ้นระบบแล้ว`);
        window.setTimeout(() => setNotice(""), 3200);
      }
    };
    const onOffline = () => setIsOffline(true);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    return () => {
      active = false;
      rt.close();
      realtimeRef.current = null;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [location.id]);
  const sceneImage = location.sceneImage ?? "/assets/scenes/bangkok.webp";
  const treeBounds = location.treeBounds;
  const anchors = treeBounds
    ? TREE_ANCHORS.map(([x, y]) => [
        treeBounds[0] + x * treeBounds[2],
        treeBounds[1] + y * treeBounds[3],
      ])
    : ANCHORS;

  const wishByAnchor = useMemo(() => {
    const map = new Map<number, WishEntry>();
    for (const w of wishes) {
      if (!map.has(w.anchor)) map.set(w.anchor, w);
    }
    return map;
  }, [wishes]);

  async function handleHang(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (selectedAnchor === null || !trimmed || saving) return;

    setSaving(true);
    const idempotencyKey =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`;

    const payload = {
      locationId: location.id,
      anchorIndex: selectedAnchor,
      ornamentType: selectedOrnament,
      senderName: sender.trim() || null,
      message: trimmed,
      idempotencyKey,
    };

    let entry: WishEntry = {
      id: idempotencyKey,
      anchor: selectedAnchor,
      ornament: selectedOrnament,
      sender: sender.trim() || undefined,
      text: trimmed,
    };

    let syncedRemote = false;
    if (typeof navigator === "undefined" || navigator.onLine) {
      try {
        const res = await fetch("/api/wishes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          syncedRemote = true;
          const data = await res.json();
          if (data?.wish?.id) {
            entry = {
              id: data.wish.id,
              anchor: data.wish.anchor_index,
              ornament: data.wish.ornament_type,
              sender: data.wish.sender_name ?? undefined,
              text: data.wish.message,
            };
          }
        }
      } catch {
        syncedRemote = false;
      }
    }

    if (!syncedRemote) {
      enqueueWishOutbox(payload);
    } else {
      realtimeRef.current?.sendWishBroadcast(entry);
    }

    const next = [entry, ...wishes];
    setWishes(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
    setSaving(false);
    setText("");
    setSender("");
    setSelectedAnchor(null);
    setMode("scene");
    setNotice(
      syncedRemote
        ? "แขวนคำอวยพรบนต้นไม้แล้ว"
        : "บันทึกไว้ในโหมดออฟไลน์แล้ว จะซิงก์อัตโนมัติเมื่อต่อเน็ต"
    );
    window.setTimeout(() => setNotice(""), 3400);
  }

  return (
    <div className="relative flex flex-1 overflow-hidden bg-[var(--night)]">
      {/* Main 2D/2.5D Photorealistic Stage */}
      <section
        aria-label={`ฉาก ${location.nameTh}`}
        className={`relative flex-1 overflow-hidden ${
          treeBounds ? "grid place-items-center [container-type:size] max-md:mr-11" : ""
        }`}
      >
        {treeBounds && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 scale-110 bg-cover bg-center opacity-40 blur-3xl"
            style={{ backgroundImage: `url(${sceneImage})` }}
          />
        )}
        <div
          className={`relative transition-transform duration-300 ${
            treeBounds ? "aspect-square w-[min(100cqw,100cqh)]" : "h-full w-full"
          } ${
            mode === "decorate" ? "scale-[1.14] origin-[72%_52%]" : "scale-100"
          }`}
          style={treeBounds ? {
            transformOrigin: `${treeBounds[0] + treeBounds[2] / 2}% ${treeBounds[1] + treeBounds[3] / 2}%`,
          } : undefined}
        >
          <picture className="block h-full w-full">
            {location.portraitImage && (
              <source media="(max-width: 900px)" srcSet={location.portraitImage} />
            )}
            <img
              src={sceneImage}
              alt={`ต้นคริสต์มาสในฉาก ${location.nameTh}`}
              className="h-full w-full object-cover"
            />
          </picture>

          {/* Branch anchors */}
          <div className="pointer-events-none absolute inset-0">
            {anchors.map(([x, y], index) => {
              const wish = wishByAnchor.get(index);
              const isSelected = mode === "decorate" && selectedAnchor === index;
              const visible = mode === "decorate" || Boolean(wish);
              if (!visible) return null;
              const ornamentId = isSelected ? selectedOrnament : wish?.ornament;
              const ornamentMeta = ORNAMENTS.find((o) => o.id === ornamentId);

              return (
                <button
                  key={index}
                  type="button"
                  style={{ left: `${x}%`, top: `${y}%` }}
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
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 h-11 w-11 rounded-full focus-visible:outline-2"
                >
                  {mode === "decorate" && (
                    <span
                      className={`absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border transition ${
                        isSelected
                          ? "border-[var(--action-ink)] bg-[var(--action)] shadow-[0_0_16px_#f2c572]"
                          : "border-[var(--action-hover)] bg-[#10251fcc]"
                      }`}
                    />
                  )}
                  {ornamentMeta && (
                    <span
                      aria-hidden="true"
                      style={{
                        backgroundImage: "url(/assets/ui/ornaments.webp)",
                        backgroundSize: "200% 200%",
                        backgroundPosition: ornamentMeta.pos,
                      }}
                      className="block h-12 w-12 -translate-x-0.5 -translate-y-1 drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)]"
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
          className={`absolute left-3 top-3 z-20 flex items-center justify-between gap-2 transition-all sm:left-5 sm:top-4 ${
            drawerOpen ? "right-3 md:right-[23.5rem]" : "right-3 md:right-16"
          }`}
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
              onClick={() => setSnowOn((v) => !v)}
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
          <div className="pointer-events-none absolute bottom-6 left-4 z-10 max-w-md sm:bottom-10 sm:left-10">
            <p className="mb-1 text-sm font-medium text-[var(--action-hover)]">
              {location.landmark}
            </p>
            <h2
              lang="en"
              className="font-display text-5xl font-bold leading-[0.88] text-[var(--text)] drop-shadow-[0_4px_24px_rgba(8,21,18,0.85)] sm:text-7xl"
            >
              Christmas
              <br />
              in {location.nameEn}
            </h2>
            <p className="mt-3 hidden text-sm text-[var(--text)]/90 sm:block">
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

      {/* Collapsible Side Drawer (Desktop) / Toggleable Panel */}
      <aside
        aria-label="แผงกิจกรรม"
        className={`fixed bottom-0 right-0 top-14 z-30 flex w-full max-w-sm border-l border-[var(--border)] bg-[var(--panel)] shadow-2xl transition-transform duration-300 ${
          drawerOpen ? "translate-x-0" : "translate-x-[calc(100%-2.75rem)]"
        }`}
      >
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          aria-expanded={drawerOpen}
          aria-label={drawerOpen ? "พับแผงกิจกรรม" : "กางแผงกิจกรรม"}
          className="flex w-11 shrink-0 items-center justify-center border-r border-[var(--border)]/60 bg-white/[0.03] text-[var(--action)] hover:bg-[var(--raised)]"
        >
          {drawerOpen ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
        </button>

        <div className="flex flex-1 flex-col overflow-y-auto p-4">
          <div className="mb-4 grid grid-cols-2 border-b border-[var(--border)]">
            <button
              type="button"
              onClick={() => setMode(mode === "community" ? "decorate" : mode)}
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
              คำอวยพร ({wishes.length})
            </button>
          </div>

          {mode === "community" ? (
            <div className="flex flex-1 flex-col gap-3">
              <h3 className="text-lg font-bold">คำอวยพรใน{location.nameTh}</h3>
              {wishes.length === 0 ? (
                <p className="text-sm text-[var(--muted)]">
                  ยังไม่มีคำอวยพรในพื้นที่นี้ ลองแขวนคำอวยพรแรกบนต้นไม้ได้เลย
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {[...wishes].reverse().map((w) => (
                    <li key={w.id}>
                      <button
                        type="button"
                        onClick={() => setActiveWish(w)}
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--raised)] p-3 text-left text-sm text-[var(--text)] hover:border-[var(--action)]"
                      >
                        <p className="line-clamp-3">{w.text}</p>
                        {w.sender && (
                          <span className="mt-1 block text-xs font-semibold text-[var(--action)]">
                            จาก {w.sender}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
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
              <div className="grid grid-cols-2 gap-2">
                {ORNAMENTS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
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

              <label className="flex flex-col gap-1 text-xs font-semibold">
                <span>
                  ชื่อผู้ส่ง <span className="font-normal text-[var(--muted)]">(ไม่บังคับ)</span>
                </span>
                <input
                  type="text"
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
                  maxLength={140}
                  required
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="เขียนคำอวยพรของคุณ…"
                  className="rounded-xl border border-[var(--border)] bg-[var(--night)] p-3 text-sm font-normal text-[var(--text)]"
                />
              </label>

              <button
                type="submit"
                disabled={selectedAnchor === null || !text.trim()}
                className="min-h-12 w-full rounded-xl bg-[var(--action)] font-bold text-[var(--action-ink)] transition hover:bg-[var(--action-hover)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                แขวนคำอวยพร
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
