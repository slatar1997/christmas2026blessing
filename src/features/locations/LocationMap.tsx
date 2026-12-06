"use client";

import { useEffect, useRef, useState } from "react";
import { LocateFixed } from "lucide-react";
import maplibregl, { type GeoJSONSource, type Map as MapInstance } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { FestivalLocation } from "@/config/locations";
import { LoadingSpinner } from "@/components/ui/FestivalControls";

export type MapCamera = { lng: number; lat: number; zoom: number };

interface LocationMapProps {
  locations: FestivalLocation[];
  selectedId: string;
  visible: boolean;
  camera: MapCamera | null;
  focus: FestivalLocation | null;
  onCamera: (camera: MapCamera) => void;
  onSelect: (id: string) => void;
  onFallbackToList: (reason: string) => void;
}

interface BasemapData {
  rings: Array<Array<[number, number]>>;
  thailandRingIndices: number[];
}

const worldBounds: [[number, number], [number, number]] = [[-85, -36], [153, 68]];
const pointLayer = "location-points";
const pointTargetLayer = "location-point-targets";
const clusterLayer = "location-clusters";

function locationPoints(locations: FestivalLocation[]) {
  return {
    type: "FeatureCollection" as const,
    features: locations.map(location => ({
      type: "Feature" as const,
      properties: { id: location.id },
      geometry: { type: "Point" as const, coordinates: [location.lng, location.lat] },
    })),
  };
}

const pineIcon = "location-pine";

function pineIconImage() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 48;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const tree = new Path2D("M24 4 34 17H29L39 28H33L43 40H28V45H20V40H5L15 28H9L19 17H14Z");
  ctx.fillStyle = "#e6c98a";
  ctx.strokeStyle = "#08172e";
  ctx.lineWidth = 3.5;
  ctx.lineJoin = "round";
  ctx.fill(tree);
  ctx.stroke(tree);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

function cameraDuration() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 440;
}

export function LocationMap(props: LocationMapProps) {
  const { locations, selectedId, visible, focus } = props;
  const current = useRef(props);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapInstance | null>(null);
  const focused = useRef<FestivalLocation | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => { current.current = props; }, [props]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const controller = new AbortController();
    let map: MapInstance | undefined;
    let failed = false;
    const deadline = window.setTimeout(() => fail("แผนที่โหลดนานเกินไป เปิดรายการให้แล้ว"), 15_000);

    function fail(message: string) {
      if (controller.signal.aborted || failed) return;
      failed = true;
      window.clearTimeout(deadline);
      controller.abort();
      map?.remove();
      mapRef.current = null;
      map = undefined;
      current.current.onFallbackToList(message);
    }

    async function init() {
      try {
        const response = await fetch("/map/basemap.json", { signal: controller.signal });
        if (!response.ok) throw new Error("Basemap unavailable");
        const data: BasemapData = await response.json();
        if (controller.signal.aborted || !container) return;
        const thai = new Set(data.thailandRingIndices);
        const camera = current.current.camera;

        map = new maplibregl.Map({
          container,
          attributionControl: false,
          locale: {
            "NavigationControl.ZoomIn": "ซูมเข้า",
            "NavigationControl.ZoomOut": "ซูมออก",
          },
          ...(camera ? { center: [camera.lng, camera.lat], zoom: camera.zoom } : { bounds: worldBounds, fitBoundsOptions: { padding: 30 } }),
          maxZoom: 16,
          dragRotate: false,
          pitchWithRotate: false,
          style: {
            version: 8,
            sources: {
              land: {
                type: "geojson",
                data: {
                  type: "FeatureCollection",
                  features: data.rings.map((ring, i) => ({
                    type: "Feature",
                    properties: { isThailand: thai.has(i) },
                    geometry: { type: "Polygon", coordinates: [ring] },
                  })),
                },
              },
              places: {
                type: "geojson",
                data: locationPoints(current.current.locations),
                cluster: true,
                clusterMaxZoom: 13,
                clusterRadius: 42,
              },
            },
            layers: [
              { id: "ocean", type: "background", paint: { "background-color": "#08172e" } },
              { id: "land", type: "fill", source: "land", paint: { "fill-color": ["case", ["get", "isThailand"], "#244c46", "#19324c"] } },
              { id: "coast", type: "line", source: "land", paint: { "line-color": "#526e89", "line-width": 0.7 } },
              {
                id: clusterLayer, type: "circle", source: "places", filter: ["has", "point_count"],
                paint: { "circle-radius": 22, "circle-opacity": 0.001 },
              },
              {
                id: "location-selected", type: "circle", source: "places", filter: ["==", ["get", "id"], current.current.selectedId],
                paint: { "circle-radius": 15, "circle-color": "#e6c98a", "circle-opacity": 0.35, "circle-stroke-width": 2, "circle-stroke-color": "#f5f7fa" },
              },
              {
                id: "location-cluster-pines", type: "symbol", source: "places", filter: ["has", "point_count"],
                layout: { "icon-image": pineIcon, "icon-size": 1.55, "icon-allow-overlap": true },
              },
              {
                id: pointLayer, type: "symbol", source: "places", filter: ["!", ["has", "point_count"]],
                layout: { "icon-image": pineIcon, "icon-allow-overlap": true },
              },
              {
                id: pointTargetLayer, type: "circle", source: "places", filter: ["!", ["has", "point_count"]],
                paint: { "circle-radius": 22, "circle-opacity": 0.001 },
              },
            ],
          },
        });
        const instance = map;
        mapRef.current = instance;
        instance.getCanvas().setAttribute("aria-label", "แผนที่สถานที่เทศกาล");
        instance.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
        instance.on("styleimagemissing", ({ id }) => {
          if (id !== pineIcon || instance.hasImage(id)) return;
          const image = pineIconImage();
          if (image) instance.addImage(id, image, { pixelRatio: 2 });
        });
        instance.on("load", () => {
          window.clearTimeout(deadline);
          if (!controller.signal.aborted) setReady(true);
        });
        instance.on("error", () => {
          if (!instance.loaded()) fail("เปิดแผนที่ไม่สำเร็จ เปิดรายการให้แล้ว");
        });
        instance.on("webglcontextlost", () => fail("แผนที่ใช้การไม่ได้ เปิดรายการให้แล้ว"));
        instance.on("moveend", () => {
          const center = instance.getCenter().wrap();
          current.current.onCamera({ lng: center.lng, lat: center.lat, zoom: instance.getZoom() });
        });
        instance.on("click", clusterLayer, async event => {
          const feature = event.features?.[0];
          if (!feature || feature.geometry.type !== "Point") return;
          const source = instance.getSource<GeoJSONSource>("places");
          try {
            const zoom = await source?.getClusterExpansionZoom(Number(feature.properties.cluster_id));
            if (zoom !== undefined && !controller.signal.aborted) {
              instance.easeTo({ center: feature.geometry.coordinates as [number, number], zoom, duration: cameraDuration() });
            }
          } catch { /* The search may have replaced this cluster. */ }
        });
        instance.on("click", pointTargetLayer, event => {
          const id = event.features?.[0]?.properties.id;
          if (typeof id === "string") current.current.onSelect(id);
        });
        for (const layer of [pointTargetLayer, clusterLayer]) {
          instance.on("mouseenter", layer, () => { instance.getCanvas().style.cursor = "pointer"; });
          instance.on("mouseleave", layer, () => { instance.getCanvas().style.cursor = ""; });
        }
      } catch {
        fail("เปิดแผนที่ไม่ได้ เปิดรายการสถานที่ให้แล้ว");
      }
    }

    void init();
    return () => {
      window.clearTimeout(deadline);
      controller.abort();
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (ready) mapRef.current?.getSource<GeoJSONSource>("places")?.setData(locationPoints(locations));
  }, [locations, ready]);

  useEffect(() => {
    if (ready) mapRef.current?.setFilter("location-selected", ["==", ["get", "id"], selectedId]);
  }, [ready, selectedId]);

  useEffect(() => {
    if (!ready || !visible) return;
    mapRef.current?.resize();
    if (!focus || focused.current === focus) return;
    focused.current = focus;
    mapRef.current?.easeTo({
      center: [focus.lng, focus.lat],
      zoom: Math.max(mapRef.current.getZoom(), 14),
      duration: cameraDuration(),
    });
  }, [focus, ready, visible]);

  return (
    <div className="relative h-full min-h-72 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--night)]">
      <div ref={containerRef} className="h-full w-full" />
      {!ready && (
        <div role="status" className="pointer-events-none absolute inset-0 grid place-content-center gap-2 bg-[var(--night)] text-sm">
          <LoadingSpinner /> กำลังโหลดแผนที่…
        </div>
      )}
      <div className="absolute right-2.5 top-27">
      <button type="button" aria-label="คืนมุมมองแผนที่" title="คืนมุมมองแผนที่"
        disabled={!ready} onClick={() => mapRef.current?.fitBounds(worldBounds, { padding: 30, duration: cameraDuration() })}
        className="festival-icon-button border border-[var(--border)] bg-[var(--panel)] text-[var(--text)]">
        <LocateFixed size={20} aria-hidden="true" />
      </button>
      </div>
      <a className="absolute top-1 left-1 inline-flex min-h-11 items-center rounded-md bg-[var(--night)] px-2 text-xs text-[var(--muted)] underline"
        href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noreferrer">Natural Earth</a>
    </div>
  );
}
