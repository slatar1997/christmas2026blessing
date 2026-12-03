"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { List, Map as MapIcon, MapPin, Search, Sparkles } from "lucide-react";
import { LOCATIONS, type FestivalLocation, type LocationScope } from "@/config/locations";

const LocationMap = dynamic(
  () => import("@/features/locations/LocationMap").then((m) => m.LocationMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[52dvh] min-h-[340px] items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--panel)] text-sm text-[var(--muted)]">
        กำลังโหลดแผนที่ MapLibre…
      </div>
    ),
  }
);

const normalize = (value: string) =>
  value.toLowerCase().normalize("NFC").replace(/[\s._’'-]+/g, "");

export function LocationPicker() {
  const [view, setView] = useState<"map" | "list">("map");
  const [scope, setScope] = useState<LocationScope>("thai");
  const [query, setQuery] = useState("");
  const [onlyReady, setOnlyReady] = useState(false);
  const [selectedId, setSelectedId] = useState<string>("bangkok");
  const [mapNotice, setMapNotice] = useState("");

  const filtered = useMemo(() => {
    const q = normalize(query);
    return LOCATIONS.filter((loc) => {
      if (loc.scope !== scope) return false;
      if (onlyReady && !loc.hasScene) return false;
      if (!q) return true;
      return [loc.nameTh, loc.nameEn, loc.landmark].some((text) =>
        normalize(text).includes(q)
      );
    }).sort((a, b) => {
      if (a.hasScene !== b.hasScene) return a.hasScene ? -1 : 1;
      return a.nameTh.localeCompare(b.nameTh, "th");
    });
  }, [scope, query, onlyReady]);

  const selected: FestivalLocation | undefined =
    LOCATIONS.find((l) => l.id === selectedId) ?? filtered[0];

  const readyCount = LOCATIONS.filter((l) => l.hasScene).length;

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-5 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:px-8">
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="ประเภทสถานที่">
            <button
              type="button"
              onClick={() => {
                setScope("thai");
                setSelectedId("bangkok");
              }}
              aria-pressed={scope === "thai"}
              className={`min-h-10 rounded-xl border px-3.5 text-sm font-bold transition ${
                scope === "thai"
                  ? "border-[#be656e] bg-[var(--accent)] text-[var(--text)]"
                  : "border-[var(--border)] bg-[var(--raised)] text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              จังหวัดไทย (77)
            </button>
            <button
              type="button"
              onClick={() => {
                setScope("world");
                setSelectedId("united-kingdom");
              }}
              aria-pressed={scope === "world"}
              className={`min-h-10 rounded-xl border px-3.5 text-sm font-bold transition ${
                scope === "world"
                  ? "border-[#be656e] bg-[var(--accent)] text-[var(--text)]"
                  : "border-[var(--border)] bg-[var(--raised)] text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              ต่างประเทศ (8)
            </button>
          </div>

          <div
            className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--night)] p-1"
            role="group"
            aria-label="มุมมอง"
          >
            <button
              type="button"
              onClick={() => {
                setView("map");
                setMapNotice("");
              }}
              aria-pressed={view === "map"}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                view === "map"
                  ? "bg-[var(--accent)] text-[var(--text)]"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              แผนที่
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              aria-pressed={view === "list"}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                view === "list"
                  ? "bg-[var(--accent)] text-[var(--text)]"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              รายการ
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาจังหวัด ประเทศ หรือแลนด์มาร์ก เช่น พระนครศรีอยุธยา, Big Ben…"
              aria-label="ค้นหาสถานที่"
              className="min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--panel)] pl-10 pr-4 text-sm text-[var(--text)] placeholder:text-[var(--muted)]"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--panel)] px-3.5 py-3 text-xs font-semibold text-[var(--muted)]">
            <input
              type="checkbox"
              checked={onlyReady}
              onChange={(e) => setOnlyReady(e.target.checked)}
              className="h-4 w-4 accent-[var(--action)]"
            />
            <span>เฉพาะพร้อมเปิด ({readyCount}/85)</span>
          </label>
        </div>

        {mapNotice && (
          <p role="status" className="text-xs font-semibold text-[var(--action)]">
            {mapNotice}
          </p>
        )}

        {view === "map" ? (
          <LocationMap
            locations={filtered}
            scope={scope}
            selectedId={selected?.id ?? "bangkok"}
            onSelect={(id) => setSelectedId(id)}
            onFallbackToList={(reason) => {
              setMapNotice(reason);
              setView("list");
            }}
          />
        ) : null}

        <p className="text-xs text-[var(--muted)]" role="status">
          {filtered.length > 0
            ? `พบ ${filtered.length} สถานที่`
            : "ไม่พบสถานที่ที่ตรงกับคำค้นหา"}
        </p>

        {(view === "list" || query.trim().length > 0) && (
          <div className="grid max-h-[50dvh] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((loc) => {
              const active = selected?.id === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setSelectedId(loc.id)}
                  aria-pressed={active}
                  className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-[var(--action)] bg-[#29493a] text-[var(--action)]"
                      : "border-[var(--border)] bg-[var(--raised)] text-[var(--text)] hover:border-[var(--action)]/70"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-bold leading-snug">{loc.nameTh}</span>
                    {loc.hasScene ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--action)]/20 px-2 py-0.5 text-[11px] font-bold text-[var(--action)]">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        พร้อม
                      </span>
                    ) : (
                      <span className="shrink-0 text-[11px] text-[var(--muted)]">
                        รอสร้างภาพ
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-[var(--muted)]">
                    {loc.landmark}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <aside className="flex flex-col gap-4 self-start rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5 shadow-xl lg:sticky lg:top-20">
        {selected ? (
          <>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[var(--action)]">
                  {selected.scope === "world" ? "ต่างประเทศ" : "ประเทศไทย"}
                </p>
                <h2 className="mt-0.5 text-2xl font-bold text-[var(--text)]">
                  {selected.nameTh}
                </h2>
                <p className="text-sm text-[var(--muted)]">{selected.landmark}</p>
              </div>
              <MapPin className="h-5 w-5 shrink-0 text-[var(--action)]" aria-hidden="true" />
            </div>

            {selected.previewImage ? (
              <div
                className={`w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--night)] ${
                  selected.treeBounds ? "aspect-square" : "aspect-video"
                }`}
              >
                <img
                  src={selected.previewImage}
                  alt={`ภาพตัวอย่างฉาก ${selected.nameTh}`}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--night)]/70 p-4 text-center">
                <p className="text-sm font-semibold text-[var(--text)]">
                  อยู่ระหว่างคิวสร้างภาพฉากจริง
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  พิกัด {selected.lat.toFixed(3)}°N, {selected.lng.toFixed(3)}°E · ใช้ภาพสมจริงเมื่อสร้างครบตาม Workflow 15
                </p>
              </div>
            )}

            {selected.hasScene ? (
              <Link
                href={`/scene/${selected.id}`}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[var(--action)] px-5 text-base font-bold text-[var(--action-ink)] transition hover:bg-[var(--action-hover)]"
              >
                ไปที่นี่
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex min-h-12 w-full cursor-not-allowed items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--raised)] px-5 text-sm font-semibold text-[var(--muted)] opacity-75"
              >
                กำลังทยอยสร้างภาพฉากนี้
              </button>
            )}
          </>
        ) : (
          <p className="text-sm text-[var(--muted)]">เลือกสถานที่จากแผนที่หรือรายการเพื่อดูตัวอย่าง</p>
        )}
      </aside>
    </div>
  );
}
