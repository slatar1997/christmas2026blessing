"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SceneRealtimeConnection, WishConnectionState } from "@/lib/client/realtime";
import { FIREWORKS_END_MS, NEW_YEAR_2027_MS } from "@/lib/server/time";
import { countdownHref } from "./countdownNavigation";
import { MAX_ROOM_QUEUE, queueRoomFirework, readRoomFirework, ROOM_LAUNCH_LEAD_MS, ROOM_SEND_COOLDOWN_MS, scheduleRoomFireworks, type RoomFirework } from "./countdownRoomEvents";
import { readNewYearClock } from "./useNewYearClock";
import { CELEBRATION_TEXT_SLOT_MS, readFireworkText } from "./fireworkTextCues";

const isOfficialTime = (now: number) => now >= NEW_YEAR_2027_MS && now < FIREWORKS_END_MS;
export const OFFICIAL_WARMUP_MS = 8_000;
const canSyncOfficialMessage = (now: number) =>
  now >= NEW_YEAR_2027_MS - OFFICIAL_WARMUP_MS && now < NEW_YEAR_2027_MS + 2 * CELEBRATION_TEXT_SLOT_MS;

export function useCountdownRoom(locationId: string, initialRoom: string | undefined, onStandardPreview: (startedAt: number, message: string) => void) {
  const [room, setRoom] = useState(initialRoom === "main" ? undefined : initialRoom);
  const [connectionState, setConnectionState] = useState<WishConnectionState>("connecting");
  const [count, setCount] = useState(0);
  const [events, setEvents] = useState<RoomFirework[]>([]);
  const receivedEvents = useRef<RoomFirework[]>([]);
  const [sendError, setSendError] = useState(false);
  const [sending, setSending] = useState(false);
  const connection = useRef<SceneRealtimeConnection | null>(null);
  const [officialMessage, setOfficialMessage] = useState<RoomFirework>();
  const sender = useRef("");
  const lastSent = useRef(-Infinity);
  const pending = useRef(false);
  const queue = useMemo(() => scheduleRoomFireworks(events), [events]);

  useEffect(() => {
    if (!room) return;
    let active = true;
    let latest: RoomFirework | undefined;
    let lastReply = -Infinity;
    function remember(event: RoomFirework) {
      if (event.startedAt >= NEW_YEAR_2027_MS) return;
      if (latest && (latest.startedAt > event.startedAt ||
          (latest.startedAt === event.startedAt && latest.id >= event.id))) return;
      latest = event;
      setOfficialMessage(event);
    }
    void import("@/lib/client/realtime").then(({ connectSceneRealtime }) => {
      if (!active) return;
      sender.current = crypto.randomUUID();
      connection.current = connectSceneRealtime(`countdown:${locationId}:${room}`, locationId, {
        onConnectionState: setConnectionState,
        onOnlineCount: setCount,
        onFireworkBurst(payload) {
          const now = readNewYearClock();
          // The existing room channel can catch a reconnecting viewer up to the
          // optional official message while at least one peer still has it.
          if (canSyncOfficialMessage(now) && payload && typeof payload === "object") {
            if ("officialMessageRequest" in payload && payload.officialMessageRequest === true) {
              if (latest && now - lastReply >= 1000) {
                lastReply = now;
                void connection.current?.sendFireworkBurst({ officialMessage: latest });
              }
              return;
            }
            if ("officialMessage" in payload) {
              const saved = payload.officialMessage;
              if (saved && typeof saved === "object" && "startedAt" in saved && typeof saved.startedAt === "number") {
                const event = readRoomFirework(saved, saved.startedAt);
                if (event) remember(event);
              }
              return;
            }
          }
          const event = readRoomFirework(payload, now);
          if (!now || isOfficialTime(now)) return;
          if (event) {
            if (!isOfficialTime(event.startedAt)) {
              const next = queueRoomFirework(receivedEvents.current, event, now);
              if (next !== receivedEvents.current) {
                receivedEvents.current = next;
                remember(event);
                setEvents(next);
              }
            }
            return;
          }
          // Keep the standard preview compatible with existing countdown rooms.
          if (!payload || typeof payload !== "object" || "id" in payload || "message" in payload) return;
          const { startedAt, previewMessage } = payload as { startedAt?: unknown; previewMessage?: unknown };
          if (typeof startedAt === "number" && Number.isFinite(startedAt) &&
            startedAt >= now - 2500 && startedAt <= now + 500 && !isOfficialTime(startedAt)) {
            onStandardPreview(startedAt, readFireworkText(previewMessage));
          }
        },
      });
    }).catch(() => { if (active) setConnectionState("unavailable"); });
    return () => {
      active = false;
      connection.current?.close();
      connection.current = null;
    };
  }, [locationId, onStandardPreview, room]);

  useEffect(() => {
    const tail = queue.at(-1);
    if (!tail) return;
    const timer = window.setTimeout(() => {
      if (receivedEvents.current !== events) return;
      receivedEvents.current = [];
      setEvents(receivedEvents.current);
    }, Math.max(0, tail.endsAt - readNewYearClock()));
    return () => window.clearTimeout(timer);
  }, [events, queue]);

  const invitationPath = room ? countdownHref(locationId, { room }) : undefined;

  function createInvitation() {
    if (room) return;
    const id = crypto.randomUUID();
    const url = new URL(window.location.href);
    url.searchParams.set("room", id);
    window.history.replaceState(null, "", url);
    setRoom(id);
  }

  async function launch(message: string) {
    const now = readNewYearClock();
    const startedAt = Math.round(now + ROOM_LAUNCH_LEAD_MS);
    const active = connection.current;
    if (!active || !now || isOfficialTime(now) || isOfficialTime(startedAt) ||
      pending.current || now - lastSent.current < ROOM_SEND_COOLDOWN_MS ||
      queue.length >= MAX_ROOM_QUEUE) {
      setSendError(Boolean(now && !isOfficialTime(now) && !isOfficialTime(startedAt)));
      return;
    }
    pending.current = true;
    setSending(true);
    setSendError(false);
    lastSent.current = now;
    const id = crypto.randomUUID();
    const accepted = await active.sendFireworkBurst({
      id, sender: sender.current, seed: Number.parseInt(id.slice(0, 8), 16), startedAt, message,
    });
    if (connection.current !== active) return;
    pending.current = false;
    setSending(false);
    setSendError(!accepted);
  }

  function shareStandardPreview(startedAt: number, message: string) {
    if (connectionState === "connected") {
      void connection.current?.sendFireworkBurst(message ? { startedAt, previewMessage: message } : { startedAt });
    }
  }

  const requestOfficialMessage = useCallback(() => {
    if (canSyncOfficialMessage(readNewYearClock())) void connection.current?.sendFireworkBurst({ officialMessageRequest: true });
  }, []);

  return { room, connectionState, count, queue, invitationPath, createInvitation, launch, sendError, sending,
    shareStandardPreview, officialMessage, requestOfficialMessage };
}
