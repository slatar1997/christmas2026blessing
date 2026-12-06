import { readFireworkText } from "./fireworkTextCues";

export type CountdownContext = { room?: string; previewStart?: number; message?: string };

export function readCountdownContext(room: unknown, preview: unknown, message?: unknown): CountdownContext {
  const previewStart = typeof preview === "string" && /^\d{13}$/.test(preview) ? Number(preview) : undefined;
  return { room: typeof room === "string" && /^[a-z0-9_-]{1,64}$/i.test(room) ? room : undefined, previewStart,
    message: previewStart === undefined ? undefined : readFireworkText(message) };
}

function contextParams({ room, previewStart, message }: CountdownContext) {
  const params = new URLSearchParams();
  if (room && room !== "main") params.set("room", room);
  if (previewStart !== undefined) params.set("preview", String(Math.round(previewStart)));
  if (previewStart !== undefined && message) params.set("message", message);
  return params;
}

export function countdownHref(locationId: string, context: CountdownContext) {
  const query = contextParams(context).toString();
  return `/countdown/${encodeURIComponent(locationId)}${query ? "?" + query : ""}`;
}

export function countdownLocationsHref(locationId: string, context: CountdownContext) {
  const params = contextParams(context);
  params.set("mode", "countdown");
  params.set("from", locationId);
  return `/locations?${params}`;
}
