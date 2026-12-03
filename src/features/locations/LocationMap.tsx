"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { FestivalLocation, LocationScope } from "@/config/locations";

interface LocationMapProps {
  locations: FestivalLocation[];
  scope: LocationScope;
  selectedId: string;
  onSelect: (id: string) => void;
  onFallbackToList: (reason: string) => void;
}

interface BasemapData {
  rings: Array<Array<[number, number]>>;
  thailandRingIndices: number[];
}

export function LocationMap({
  locations,
  scope,
  selectedId,
  onSelect,
  onFallbackToList,
}: LocationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [status, setStatus] = useState("กำลังโหลดแผนที่…");

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let map: maplibregl.Map | null = null;

    async function init() {
      try {
        const res = await fetch("/map/basemap.json");
        if (!res.ok) throw new Error("basemap fetch failed");
        const basemap: BasemapData = await res.json();
        if (cancelled || !container) return;

        const worldFeatures = basemap.rings.map((ring, idx) => ({
          type: "Feature" as const,
          properties: {
            isThailand: basemap.thailandRingIndices.includes(idx),
          },
          geometry: {
            type: "Polygon" as const,
            coordinates: [ring],
          },
        }));

        const pointsFeatures = locations.map((loc) => ({
          type: "Feature" as const,
          properties: {
            id: loc.id,
            nameTh: loc.nameTh,
            hasScene: loc.hasScene ? 1 : 0,
            isSelected: loc.id === selectedId ? 1 : 0,
          },
          geometry: {
            type: "Point" as const,
            coordinates: [loc.lng, loc.lat],
          },
        }));

        map = new maplibregl.Map({
          container,
          attributionControl: false,
          center: scope === "thai" ? [100.8, 13.4] : [18, 22],
          zoom: scope === "thai" ? 4.8 : 1.15,
          minZoom: 0.8,
          maxZoom: 11,
          style: {
            version: 8,
            sources: {
              land: {
                type: "geojson",
                data: {
                  type: "FeatureCollection",
                  features: worldFeatures,
                },
              },
              places: {
                type: "geojson",
                data: {
                  type: "FeatureCollection",
                  features: pointsFeatures,
                },
                cluster: true,
                clusterMaxZoom: 7,
                clusterRadius: 42,
              },
            },
            layers: [
              {
                id: "bg",
                type: "background",
                paint: { "background-color": "#10251f" },
              },
              {
                id: "land-fill",
                type: "fill",
                source: "land",
                paint: {
                  "fill-color": [
                    "case",
                    ["==", ["get", "isThailand"], true],
                    "#335943",
                    "#244535",
                  ],
                },
              },
              {
                id: "land-outline",
                type: "line",
                source: "land",
                paint: {
                  "line-color": "#506854",
                  "line-width": 0.9,
                },
              },
              {
                id: "clusters",
                type: "circle",
                source: "places",
                filter: ["has", "point_count"],
                paint: {
                  "circle-color": "#173127",
                  "circle-stroke-color": "#f2c572",
                  "circle-stroke-width": 2,
                  "circle-radius": [
                    "step",
                    ["get", "point_count"],
                    16,
                    10,
                    20,
                    25,
                    24,
                  ],
                },
              },
              {
                id: "cluster-count",
                type: "symbol",
                source: "places",
                filter: ["has", "point_count"],
                layout: {
                  "text-field": "{point_count_abbreviated}",
                  "text-size": 12,
                },
                paint: {
                  "text-color": "#f2c572",
                },
              },
              {
                id: "unclustered-point",
                type: "circle",
                source: "places",
                filter: ["!", ["has", "point_count"]],
                paint: {
                  "circle-color": [
                    "case",
                    ["==", ["get", "hasScene"], 1],
                    "#f2c572",
                    "#a3d5a6",
                  ],
                  "circle-radius": [
                    "case",
                    ["==", ["get", "hasScene"], 1],
                    8,
                    6,
                  ],
                  "circle-stroke-width": 2,
                  "circle-stroke-color": "#10251f",
                },
              },
            ],
          },
        });

        map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");

        map.on("click", "clusters", async (e) => {
          const features = map?.queryRenderedFeatures(e.point, { layers: ["clusters"] });
          const clusterId = features?.[0]?.properties?.cluster_id;
          const src = map?.getSource("places") as maplibregl.GeoJSONSource | undefined;
          if (!src || clusterId === undefined) return;
          try {
            const zoom = await src.getClusterExpansionZoom(clusterId);
            const coords = (features?.[0]?.geometry as GeoJSON.Point).coordinates as [number, number];
            map?.easeTo({ center: coords, zoom });
          } catch {
            // ignore
          }
        });

        map.on("click", "unclustered-point", (e) => {
          const id = e.features?.[0]?.properties?.id;
          if (typeof id === "string") onSelect(id);
        });

        map.on("mouseenter", "clusters", () => {
          if (map) map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", "clusters", () => {
          if (map) map.getCanvas().style.cursor = "";
        });
        map.on("mouseenter", "unclustered-point", () => {
          if (map) map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", "unclustered-point", () => {
          if (map) map.getCanvas().style.cursor = "";
        });

        map.on("load", () => {
          if (!cancelled) setStatus("");
        });

        mapRef.current = map;
      } catch {
        if (!cancelled) {
          onFallbackToList("เปิดแผนที่ WebGL ไม่ได้ สลับเป็นมุมมองรายการให้แล้ว");
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update GeoJSON data & camera when scope/locations change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const src = map.getSource("places") as maplibregl.GeoJSONSource | undefined;
    if (src) {
      src.setData({
        type: "FeatureCollection",
        features: locations.map((loc) => ({
          type: "Feature" as const,
          properties: {
            id: loc.id,
            nameTh: loc.nameTh,
            hasScene: loc.hasScene ? 1 : 0,
            isSelected: loc.id === selectedId ? 1 : 0,
          },
          geometry: {
            type: "Point" as const,
            coordinates: [loc.lng, loc.lat],
          },
        })),
      });
    }
    map.easeTo({
      center: scope === "thai" ? [100.8, 13.4] : [18, 22],
      zoom: scope === "thai" ? 4.8 : 1.15,
      duration: 550,
    });
  }, [locations, scope, selectedId]);

  return (
    <div className="relative h-[52dvh] min-h-[340px] w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--night)]">
      <div ref={containerRef} className="h-full w-full" />
      {status && (
        <div
          role="status"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[var(--night)]/80 text-sm font-semibold text-[var(--muted)]"
        >
          {status}
        </div>
      )}
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-[var(--border)] bg-[var(--night)]/90 px-3 py-1.5 text-xs text-[var(--muted)]">
        <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-[var(--action)] align-middle" />
        ฉากพร้อมเปิดแล้ว ·
        <span className="mx-2 inline-block h-2.5 w-2.5 rounded-full bg-[#a3d5a6] align-middle" />
        รอสร้างภาพ
      </div>
    </div>
  );
}
