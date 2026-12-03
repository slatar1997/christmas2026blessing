"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { FestivalLocation } from "@/config/locations";

interface LocationMapProps {
  locations: FestivalLocation[];
  onSelect: (id: string) => void;
  onFallbackToList: (reason: string) => void;
}

interface BasemapData {
  rings: Array<Array<[number, number]>>;
  thailandRingIndices: number[];
}

const PINE_COLORS = {
  "pine-ready": "#f2c572",
  "pine-pending": "#a3d5a6",
} as const;

function drawPine(color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 56;
  const context = canvas.getContext("2d");
  if (!context) return;

  const silhouette = new Path2D("M24 4 35 19 30 19 41 34 35 34 45 46 28 46 28 52 20 52 20 46 3 46 13 34 7 34 18 19 13 19Z");
  context.lineJoin = "round";
  context.strokeStyle = "#10251f";
  context.lineWidth = 4;
  context.stroke(silhouette);
  context.fillStyle = color;
  context.fill(silhouette);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

export function LocationMap({
  locations,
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
          },
          geometry: {
            type: "Point" as const,
            coordinates: [loc.lng, loc.lat],
          },
        }));

        map = new maplibregl.Map({
          container,
          attributionControl: false,
          bounds: [[-78, -36], [153, 68]],
          fitBoundsOptions: { padding: 24 },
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
                type: "symbol",
                source: "places",
                filter: ["has", "point_count"],
                layout: {
                  "icon-image": "pine-ready",
                  "icon-allow-overlap": true,
                  "icon-size": [
                    "step",
                    ["get", "point_count"],
                    1.2,
                    10,
                    1.45,
                    25,
                    1.7,
                  ],
                },
              },
              {
                id: "unclustered-point",
                type: "symbol",
                source: "places",
                filter: ["!", ["has", "point_count"]],
                layout: {
                  "icon-image": [
                    "case",
                    ["==", ["get", "hasScene"], 1],
                    "pine-ready",
                    "pine-pending",
                  ],
                  "icon-allow-overlap": true,
                  "icon-size": 0.85,
                },
              },
            ],
          },
        });

        map.on("styleimagemissing", ({ id }) => {
          if (id !== "pine-ready" && id !== "pine-pending") return;
          const icon = drawPine(PINE_COLORS[id]);
          if (icon) map?.addImage(id, icon, { pixelRatio: 2 });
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

  // Update map markers when the search results change.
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
          },
          geometry: {
            type: "Point" as const,
            coordinates: [loc.lng, loc.lat],
          },
        })),
      });
    }
  }, [locations]);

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
    </div>
  );
}
