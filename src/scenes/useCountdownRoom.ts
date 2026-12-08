"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { SceneRealtimeConnection, WishConnectionState } from "@/lib/client/realtime";
import { FIREWORKS_END_MS, NEW_YEAR_2027_MS } from "@/lib/server/time";
import { countdownHref } from "./countdownNavigation";
import { MAX_ROOM_QUEUE, queueRoomFirework, readRoomFirework, ROOM_LAUNCH_LEAD_MS, ROOM_SEND_COOLDOWN_MS, scheduleRoomFireworks, type RoomFirework } from "./countdownRoomEvents";
import { readNewYearClock } from "./useNewYearClock";

const isOfficialTime = (now: number) => now >= NEW_YEAR_2027_MS && now < FIREWORKS_END_MS;

export function useCountdownRoom(locationId: string, initialRoom: string | undefined, onStandardPreview: (startedAt: number) => void) {
  const [room, setRoom] = useState(initialRoom === "main" ? undefined : initialRoom);
  const [connectionState, setConnectionState] = useState<WishConnectionState>("connecting");
  const [count, setCount] = useState(0);
  const [events, setEvents] = useState<RoomFirework[]>([]);
  const [sendError, setSendError] = useState(false);
  const [sending, setSending] = useState(false);
  const connection = useRef<SceneRealtimeConnection | null>(null);
  const sender = useRef("");
  const lastSent = useRef(-Infinity);
  const pending = useRef(false);
  const queue = useMemo(() => scheduleRoomFireworks(events), [events]);

  useEffect(() => {
    if (!room) return;
    let active = true;
    void import("@/lib/client/realtime").then(({ connectSceneRealtime }) => {
      if (!active) return;
      sender.current = crypto.randomUUID();
      connection.current = connectSceneRealtime(`countdown:${locationId}:${room}`, locationId, {
        onConnectionState: setConnectionState,
        onOnlineCount: setCount,
        onFireworkBurst(payload) {
          const now = readNewYearClock();
          const event = readRoomFirework(payload, now);
          if (!now || isOfficialTime(now)) return;
          if (event) {
            if (!isOfficialTime(event.startedAt)) setEvents(previous => queueRoomFirework(previous, event, now));
            return;
          }
          // Keep the standard preview compatible with existing countdown rooms.
          if (!payload || typeof payload !== "object" || "id" in payload || "message" in payload) return;
          const { startedAt } = payload as { startedAt?: unknown };
          if (typeof startedAt === "number" && Number.isFinite(startedAt) &&
            startedAt >= now - 2500 && startedAt <= now + 500 && !isOfficialTime(startedAt)) onStandardPreview(startedAt);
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
    const timer = window.setTimeout(() => setEvents(current => current === events ? [] : current), Math.max(0, tail.endsAt - readNewYearClock()));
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

  function shareStandardPreview(startedAt: number) {
    if (connectionState === "connected") void connection.current?.sendFireworkBurst({ startedAt });
  }

  return { room, connectionState, count, queue, invitationPath, createInvitation, launch, sendError, sending, shareStandardPreview };
}
