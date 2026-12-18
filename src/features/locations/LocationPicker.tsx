"use client";

import dynamic from "next/dynamic";
import { Check, ChevronLeft, ChevronRight, List, Map as MapIcon, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { IconButton, LoadingSpinner } from "@/components/ui/FestivalControls";
import { LOCATIONS, getLocation, type FestivalLocation } from "@/config/locations";
import { countdownHref, type CountdownContext } from "@/scenes/countdownNavigation";
import { LocationPreview, LocationThumbnail } from "./LocationPreview";
import { normalizeLocationText, provinceRegions, regions, searchRank, type Region } from "./locationSearch";
import type { MapCamera } from "./LocationMap";

const LocationMap = dynamic(() => import("./LocationMap").then(module => module.LocationMap), {
  ssr: false,
  loading: () => <div role="status" className="grid h-full place-content-center gap-2 rounded-2xl bg-[var(--panel)]"><LoadingSpinner /> กำลังเปิดแผนที่…</div>,
});

type Scope = "all" | "thai" | "world";
type View = "map" | "list";
type Sort = "alphabetical" | "popular" | "recent";
const scopes = [["all", "ทั้งหมด"], ["thai", "ประเทศไทย"], ["world", "ต่างประเทศ"]] as const;
const regionFilters = Object.keys(regions) as Region[];
const storageKey = "festival.location-explorer.v2";
const thaiOrder = new Intl.Collator("th");

function highlighted(text: string, query: string) {
  const normalized = normalizeLocationText(text);
  const start = normalized.indexOf(query);
  if (!query || start < 0) return text;

  const indexes: number[] = [];
  let offset = 0;
  for (const char of text.normalize("NFC")) {
    for (let i = 0; i < normalizeLocationText(char).length; i++) indexes.push(offset);
    offset += char.length;
  }
  const source = text.normalize("NFC");
  const first = indexes[start];
  const next = indexes[start + query.length - 1];
  const last = next + (String.fromCodePoint(source.codePointAt(next) ?? 0).length || 1);
  return <>{source.slice(0, first)}<mark className="rounded bg-[var(--action)] text-[var(--action-ink)]">{source.slice(first, last)}</mark>{source.slice(last)}</>;
}

export function LocationPicker({ initialLocationId, countdown, wishCounts }: {
  initialLocationId?: string;
  countdown?: CountdownContext;
  wishCounts: Record<string, number> | null;
}) {
  const [view, setView] = useState<View | null>(null);
  const [openedMap, setOpenedMap] = useState(false);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<Scope>("all");
  const [region, setRegion] = useState<Region | null>(null);
  const [sort, setSort] = useState<Sort>("alphabetical");
  const [selectedId, setSelectedId] = useState(() => getLocation(initialLocationId ?? "")?.id ?? "bangkok");
  const [recent, setRecent] = useState<string[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [suggestions, setSuggestions] = useState(true);
  const [highlight, setHighlight] = useState(-1);
  const [focusRequest, setFocusRequest] = useState<FestivalLocation | null>(null);
  const [mapNotice, setMapNotice] = useState("");
  const [initialCamera, setInitialCamera] = useState<MapCamera | null>(null);
  const camera = useRef<MapCamera | null>(null);
  const results = useRef<HTMLUListElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const modeKey = storageKey + (countdown ? ".countdown" : ".christmas");

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      let startView: View = matchMedia("(max-width: 767px)").matches ? "list" : "map";
      try {
        const saved = JSON.parse(sessionStorage.getItem(modeKey) ?? "{}");
        const savedView = localStorage.getItem(storageKey + ".view");
        if (savedView === "list" || savedView === "map") startView = savedView;
        if (!initialLocationId && typeof saved.selectedId === "string" && getLocation(saved.selectedId)) setSelectedId(saved.selectedId);
        if (typeof saved.query === "string") setQuery(saved.query.slice(0, 120));
        if (scopes.some(([id]) => id === saved.scope)) setScope(saved.scope);
        if (regionFilters.includes(saved.region)) setRegion(saved.region);
        if (saved.sort === "popular" || saved.sort === "recent") setSort(saved.sort);
        if (saved.camera && [saved.camera.lng, saved.camera.lat, saved.camera.zoom].every(Number.isFinite)
          && Math.abs(saved.camera.lat) < 86 && Math.abs(saved.camera.lng) <= 180 && saved.camera.zoom >= 0 && saved.camera.zoom <= 16) {
          camera.current = saved.camera;
          setInitialCamera(saved.camera);
        }
        const visits = JSON.parse(localStorage.getItem(storageKey + ".recent") ?? "[]");
        if (Array.isArray(visits)) setRecent(visits.filter(id => typeof id === "string" && getLocation(id)).slice(0, 12));
      } catch { /* Storage may be unavailable. */ }
      setOpenedMap(startView === "map");
      setView(startView);
    });
    return () => cancelAnimationFrame(frame);
  }, [initialLocationId, modeKey]);

  useEffect(() => {
    if (!view) return;
    try { sessionStorage.setItem(modeKey, JSON.stringify({ query, scope, region, sort, selectedId, camera: camera.current })); }
    catch { /* The explorer still works without storage. */ }
  }, [modeKey, query, scope, region, sort, selectedId, view]);

  const q = normalizeLocationText(query);
  const filtered = useMemo(() => LOCATIONS
    .filter(location => (scope === "all" || location.scope === scope) &&
      (!region || provinceRegions.get(location.id) === region))
    .map(location => ({ location, rank: searchRank(location.id, q) }))
    .filter(item => Number.isFinite(item.rank))
    .sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      if (sort === "popular" && wishCounts) {
        const difference = (wishCounts[b.location.id] ?? 0) - (wishCounts[a.location.id] ?? 0);
        if (difference) return difference;
      }
      if (sort === "recent") {
        const order = (id: string) => recent.includes(id) ? recent.indexOf(id) : Infinity;
        const difference = order(a.location.id) - order(b.location.id);
        if (difference) return difference;
      }
      return thaiOrder.compare(a.location.nameTh, b.location.nameTh);
    }).map(item => item.location), [scope, region, q, sort, recent, wishCounts]);

  useEffect(() => {
    if (highlight >= 0) results.current?.children.item(highlight)?.scrollIntoView({ block: "nearest" });
  }, [highlight]);

  const selected = getLocation(selectedId) ?? LOCATIONS[0];
  const destination = countdown ? countdownHref(selected.id, countdown) : `/scene/${selected.id}`;
  const showResults = view === "list" || (suggestions && Boolean(q));

  function select(location: FestivalLocation, fromList: boolean) {
    setSelectedId(location.id);
    setHighlight(-1);
    if (fromList) {
      setFocusRequest({ ...location });
      if (view === "list" && !matchMedia("(min-width: 960px)").matches && location.hasScene) {
        requestAnimationFrame(() => document.getElementById("explorer-enter-location")?.scrollIntoView({ block: "nearest" }));
      }
    }
    else results.current?.querySelector(`[data-location-id="${location.id}"]`)?.scrollIntoView({ block: "nearest" });
    if (view === "map") setSuggestions(false);
  }

  function switchView(next: View) {
    if (next === "map" && !openedMap) {
      setInitialCamera(camera.current);
      setOpenedMap(true);
    }
    setMapNotice("");
    setView(next);
    try { localStorage.setItem(storageKey + ".view", next); } catch { /* Optional preference. */ }
  }

  function saveCamera(next: MapCamera) {
    camera.current = next;
    try {
      const stored = JSON.parse(sessionStorage.getItem(modeKey) ?? "{}");
      sessionStorage.setItem(modeKey, JSON.stringify({ ...stored, camera: next }));
    } catch { /* Optional preference. */ }
  }

  function visit() {
    const next = [selected.id, ...recent.filter(id => id !== selected.id)].slice(0, 12);
    setRecent(next);
    try { localStorage.setItem(storageKey + ".recent", JSON.stringify(next)); } catch { /* Optional preference. */ }
  }

  function clear() {
    setQuery(""); setScope("all"); setRegion(null); setSort("alphabetical"); setHighlight(-1);
    search.current?.focus();
  }

  const switcher = <div aria-label="มุมมองสถานที่" role="group" className="flex gap-1">
    {(["map", "list"] as const).map(mode => {
      const Icon = mode === "map" ? MapIcon : List;
      return <button key={mode} type="button" aria-pressed={view === mode} onClick={() => switchView(mode)}
        className="festival-tab inline-flex items-center gap-1.5 px-3 text-sm"><Icon size={16} aria-hidden="true" /> {mode === "map" ? "แผนที่" : "รายการ"}</button>;
    })}
  </div>;

  const controls = <>
    <div className="relative">
      <Search size={18} className="pointer-events-none absolute left-3 top-3.5 text-[var(--muted)]" aria-hidden="true" />
      <input ref={search} type="search" autoComplete="off" value={query} maxLength={120} aria-label="ค้นหาสถานที่" aria-describedby="explorer-keyboard-hint"
        placeholder="ค้นหาสถานที่หรือแลนด์มาร์ก"
        className="min-h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--night)] pl-10 pr-12 text-sm placeholder:text-[var(--muted)] [&::-webkit-search-cancel-button]:hidden"
        onFocus={() => setSuggestions(true)}
        onChange={event => { setQuery(event.target.value); setHighlight(-1); setSuggestions(true); }}
        onKeyDown={event => {
          if (event.key === "Escape") { event.preventDefault(); setSuggestions(false); setHighlight(-1); }
          if (event.key === "Enter" && filtered.length) { event.preventDefault(); select(filtered[Math.max(0, highlight)], true); }
          if ((event.key === "ArrowDown" || event.key === "ArrowUp") && filtered.length) {
            event.preventDefault();
            setSuggestions(true);
            setHighlight(previous => (previous + (event.key === "ArrowDown" ? 1 : previous < 0 ? 0 : -1) + filtered.length) % filtered.length);
          }
        }} />
      <span id="explorer-keyboard-hint" className="sr-only">ใช้ปุ่มลูกศรเพื่อเลื่อนในผลค้นหา กด Enter เพื่อเลือก และ Escape เพื่อปิดผลค้นหา</span>
      {highlight >= 0 && filtered[highlight] && <span className="sr-only" role="status">{filtered[highlight].nameTh}</span>}
      {query && <div className="absolute right-0.5 top-0.5"><IconButton label="ล้างการค้นหา" onClick={() => { setQuery(""); setHighlight(-1); search.current?.focus(); }}><X size={18} aria-hidden="true" /></IconButton></div>}
    </div>
    <div className="flex snap-x gap-2 overflow-x-auto p-1" role="group" aria-label="ประเทศ">
      {scopes.map(([key, label]) => <button type="button" key={key} aria-pressed={scope === key}
        onClick={() => { setScope(key); setRegion(null); setHighlight(-1); }}
        className="festival-tab shrink-0 snap-start px-3 text-sm">{label}</button>)}
    </div>
    {scope === "thai" && <div className="flex snap-x gap-2 overflow-x-auto p-1" role="group" aria-label="ภูมิภาคไทย">
      {regionFilters.map(key => <button type="button" key={key} aria-pressed={region === key}
        onClick={() => { setRegion(region === key ? null : key); setHighlight(-1); }}
        className="festival-tab shrink-0 snap-start px-3 text-xs">{regions[key][0]}</button>)}
    </div>}
    <div className="flex flex-wrap items-center gap-2 text-xs">
      {view !== "map" && <p role="status" className={`mr-auto text-[var(--muted)] ${view === null ? "md:hidden" : ""}`}>พบ {filtered.length} สถานที่</p>}
      <label className="flex items-center gap-2">เรียง
        <select className="rounded-lg border border-[var(--border)] bg-[var(--night)] px-2"
          value={sort === "popular" && !wishCounts ? "alphabetical" : sort} onChange={event => setSort(event.target.value as Sort)}>
          <option value="alphabetical">ตามชื่อ</option>
          {wishCounts && <option value="popular">ตามยอดคำอวยพร</option>}
          <option value="recent">เข้าล่าสุด</option>
        </select>
      </label>
      {(q || scope !== "all" || sort !== "alphabetical") && <button type="button" className="min-h-11 px-2 underline" onClick={clear}>ล้างตัวกรอง</button>}
    </div>
  </>;

  const list = <ul ref={results} aria-label="ผลการค้นหาสถานที่" className={`max-h-[38dvh] space-y-2 overflow-y-auto p-1 min-[960px]:block min-[960px]:max-h-[53dvh] ${view === null ? "md:hidden" : showResults ? "" : "hidden"}`}>
    {filtered.map((location, index) => <li key={location.id} data-location-id={location.id}>
      <button type="button" aria-pressed={selectedId === location.id}
        onClick={() => select(location, true)}
        className={`flex min-h-14 w-full items-center gap-2 rounded-xl border p-2 text-left ${selectedId === location.id || highlight === index ? "border-[var(--action)] bg-[var(--raised)]" : "border-[var(--border)] bg-[var(--night)]"}`}>
        <LocationThumbnail src={location.previewImage} name={location.nameTh} compact />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">{highlighted(location.nameTh, q)}</span>
          <span lang="en" className="block text-xs text-[var(--muted)]">{highlighted(location.nameEn, q)}</span>
          <span className="block text-xs text-[var(--muted)]">{highlighted(location.landmark, q)}</span>
        </span>
        {selectedId === location.id && <Check size={17} aria-hidden="true" className="shrink-0 text-[var(--action)]" />}
      </button>
    </li>)}
    {!filtered.length && <li className="rounded-xl border border-[var(--border)] bg-[var(--night)] p-4 text-sm">
      ไม่พบสถานที่ที่ตรงกับคำค้นหา ลองใช้ชื่อจังหวัดหรือแลนด์มาร์ก หรือล้างตัวกรอง
    </li>}
  </ul>;

  return (
    <div className={`mx-auto grid w-full max-w-screen-2xl min-w-0 gap-3 p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] min-[960px]:px-5 ${sidebarOpen ? "min-[960px]:grid-cols-[19rem_minmax(0,1fr)] xl:grid-cols-[22rem_minmax(0,1fr)]" : "min-[960px]:grid-cols-[3.25rem_minmax(0,1fr)]"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 min-[960px]:col-span-2">{switcher}
        {mapNotice && <p role="status" className="text-xs text-[var(--action)]">{mapNotice}</p>}
      </div>
      <section className={`min-w-0 space-y-2 min-[960px]:rounded-2xl min-[960px]:border min-[960px]:border-[var(--border)] min-[960px]:bg-[var(--panel)] min-[960px]:p-3 ${sidebarOpen ? "" : "min-[960px]:px-1"}`}>
        <div className="hidden min-[960px]:flex min-[960px]:items-center min-[960px]:justify-between">
          {sidebarOpen && <h2 className="font-bold">ค้นหาสถานที่</h2>}
          <IconButton label={sidebarOpen ? "พับแถบสถานที่" : "เปิดแถบสถานที่"} aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <ChevronLeft size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
          </IconButton>
        </div>
        <div className={`space-y-2 ${sidebarOpen ? "" : "min-[960px]:hidden"}`}>
          {controls}
          {!q && scope === "all" && sort === "alphabetical" && sidebarOpen && wishCounts && <div className="hidden min-[960px]:block">
            {Object.values(wishCounts).some(count => count > 0) && <button type="button" className="festival-tab px-3 text-xs" onClick={() => { setSort("popular"); switchView("list"); }}>ดูสถานที่ยอดนิยม</button>}
          </div>}
          {sidebarOpen || view === "map" ? list : null}
        </div>
      </section>
      <section className="min-w-0 space-y-2" aria-label="สำรวจสถานที่">
        <div className={`relative min-w-0 ${view === "map" ? "h-[max(340px,calc(100dvh-20rem))] min-[960px]:h-[max(540px,calc(100dvh-9rem))]" : view === null ? "md:h-[max(340px,calc(100dvh-20rem))] min-[960px]:h-[max(540px,calc(100dvh-9rem))]" : ""}`}>
          {view === null && <div role="status" className="absolute inset-0 hidden place-content-center gap-2 rounded-2xl bg-[var(--panel)] md:grid"><LoadingSpinner /> กำลังเปิดแผนที่…</div>}
          {openedMap && <div hidden={view !== "map"} className="absolute inset-0">
            <LocationMap locations={filtered} selectedId={selected.id} visible={view === "map"} camera={initialCamera} focus={focusRequest}
              onCamera={saveCamera}
              onSelect={id => { const location = getLocation(id); if (location) select(location, false); }}
              onFallbackToList={reason => { setMapNotice(reason); setOpenedMap(false); setView("list"); }} />
          </div>}
          <div className={view === "map"
            ? "absolute inset-x-2 bottom-2 max-h-[60%] overflow-y-auto overscroll-contain min-[960px]:left-auto min-[960px]:right-2 min-[960px]:max-h-[76%] min-[960px]:w-64"
            : view === null ? "max-w-md md:absolute md:inset-x-2 md:bottom-2 md:max-h-[60%] md:max-w-none md:overflow-y-auto min-[960px]:left-auto min-[960px]:right-2 min-[960px]:max-h-[76%] min-[960px]:w-64"
            : "w-full"}>
            <LocationPreview location={selected} destination={destination} wishes={wishCounts ? wishCounts[selected.id] ?? 0 : undefined}
              expanded={expanded || view === "list"} responsiveInitial={view === null} onToggle={() => setExpanded(!expanded)} onEnter={visit} />
          </div>
          {view === "list" && !sidebarOpen && <div className="mt-3">{list}</div>}
        </div>
      </section>
    </div>
  );
}
