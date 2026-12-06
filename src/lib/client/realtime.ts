"use client";

import { createClient, type RealtimeChannel } from "@supabase/supabase-js";

export type WishConnectionState = "connecting" | "connected" | "offline" | "reconnecting" | "unavailable";
export type WishChange = { kind: "created" | "hidden" | "restored" | "visibility" | "edited" | "deleted"; anchor?: number; id?: string; committedAt?: string };

const browserPresenceKey = "christmas2027-presence-browser";

function getBrowserPresenceKey() {
  try {
    const existing = localStorage.getItem(browserPresenceKey);
    if (existing) return existing;
    const id = globalThis.crypto.randomUUID();
    localStorage.setItem(browserPresenceKey, id);
    return localStorage.getItem(browserPresenceKey) ?? id;
  } catch {
    return undefined;
  }
}

export interface SceneRealtimeHandlers {
  onOnlineCount?: (count: number) => void;
  onVisibilityChanged?: (change: WishChange) => void;
  onConnectionState?: (state: WishConnectionState) => void;
  onWishesChanged?: (change?: WishChange) => void;
  onWishSubscription?: () => void;
  onFireworkBurst?: (payload: { startedAt?: number; message?: string }) => void;
}

export interface SceneRealtimeConnection {
  sendWishBroadcast: () => void;
  sendFireworkBurst: (startedAt?: number, message?: string) => void;
  close: () => void;
}

export function connectSceneRealtime(
  channelKey: string,
  locationId: string,
  handlers: SceneRealtimeHandlers
): SceneRealtimeConnection {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const localPresence = !url || !anonKey;
  const peerId = Math.random().toString(36).slice(2);
  const peers = new Map<string, number>();
  let presenceTimer: number | undefined;
  let closed = false;
  let lastRevision = 0;
  handlers.onConnectionState?.(!navigator.onLine ? "offline" : localPresence ? "unavailable" : "connecting");

  // Fallback BroadcastChannel for same-origin tab sync when public Realtime keys are not set
  const bc =
    typeof BroadcastChannel !== "undefined"
      ? new BroadcastChannel(`christmas2027:${channelKey}`)
      : null;

  if (bc) {
    bc.onmessage = (event) => {
      const msg = event.data;
      if (!msg || typeof msg !== "object") return;
      if (msg.type === "wish") handlers.onWishesChanged?.();
      if (msg.type === "firework") handlers.onFireworkBurst?.({ startedAt: msg.startedAt, message: msg.message });
      if (!localPresence || !handlers.onFireworkBurst || typeof msg.peer !== "string") return;
      if (msg.type === "leave") peers.delete(msg.peer);
      else if (msg.type === "join" || msg.type === "present") {
        peers.set(msg.peer, Date.now());
        if (msg.type === "join") bc.postMessage({ type: "present", peer: peerId });
      } else return;
      handlers.onOnlineCount?.(peers.size + 1);
    };
  }

  let channel: RealtimeChannel | null = null;
  let sbClient: ReturnType<typeof createClient> | null = null;

  if (url && anonKey) {
    sbClient = createClient(url, anonKey);
    const presenceKey = getBrowserPresenceKey();

    channel = sbClient.channel(`room:${channelKey}`, {
      config: { presence: { key: presenceKey } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        if (closed || !channel) return;
        const state = channel.presenceState();
        const count = Object.keys(state).length;
        if (presenceKey) handlers.onOnlineCount?.(count);
      })
      .on("broadcast", { event: "firework" }, ({ payload }) => {
        handlers.onFireworkBurst?.({ startedAt: payload?.startedAt, message: payload?.message });
      });

    if (handlers.onWishesChanged || handlers.onVisibilityChanged) {
      channel.on("postgres_changes",
        { event: "*", schema: "public", table: "wish_visibility_changes", filter: `location_id=eq.${locationId}` },
        ({ new: row, commit_timestamp: committedAt }) => {
          if (closed || !("revision" in row) || (row.location_id && row.location_id !== locationId)) return;
          const revision = Number(row.revision);
          if (!Number.isSafeInteger(revision) || revision <= lastRevision) return;
          const missed = lastRevision > 0 && revision > lastRevision + 1;
          lastRevision = revision;
          if (missed) handlers.onVisibilityChanged?.({ kind: "visibility" });
          const kind = row.event_kind;
          const change: WishChange = {
            kind: kind === "created" || kind === "hidden" || kind === "restored" || kind === "edited" || kind === "deleted" ? kind : "visibility",
            anchor: typeof row.anchor_index === "number" ? row.anchor_index : undefined,
            id: typeof row.wish_id === "string" ? row.wish_id : undefined,
            committedAt,
          };
          if (change.kind === "created") handlers.onWishesChanged?.(change);
          else handlers.onVisibilityChanged?.(change);
        }
      );
    }

    channel.subscribe(async (status) => {
      if (closed) return;
      if (status === "SUBSCRIBED" && channel) {
        handlers.onConnectionState?.("connected");
        handlers.onWishSubscription?.();
        if (handlers.onOnlineCount && presenceKey) await channel.track({ online_at: new Date().toISOString() });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        handlers.onConnectionState?.(navigator.onLine ? "reconnecting" : "offline");
      }
    });
  } else {
    if (handlers.onFireworkBurst) handlers.onOnlineCount?.(1);
    if (bc && handlers.onFireworkBurst) {
      bc.postMessage({ type: "join", peer: peerId });
      presenceTimer = window.setInterval(() => {
        const now = Date.now();
        for (const [peer, seen] of peers) if (now - seen > 15_000) peers.delete(peer);
        handlers.onOnlineCount?.(peers.size + 1);
        bc.postMessage({ type: "present", peer: peerId });
      }, 4000);
    }
  }

  function onNetworkResume() {
    const connected = channel?.state === "joined" && sbClient?.realtime.isConnected();
    handlers.onConnectionState?.(connected ? "connected" : localPresence ? "unavailable" : "reconnecting");
  }
  window.addEventListener("online", onNetworkResume);

  return {
    sendWishBroadcast() {
      // The database supplies cross-device events when Realtime is configured.
      if (localPresence || !sbClient?.realtime.isConnected()) bc?.postMessage({ type: "wish" });
    },
    sendFireworkBurst(startedAt, message) {
      if (channel) channel.send({ type: "broadcast", event: "firework", payload: { startedAt, message } });
      else bc?.postMessage({ type: "firework", startedAt, message });
    },
    close() {
      closed = true;
      window.removeEventListener("online", onNetworkResume);
      if (presenceTimer !== undefined) {
        window.clearInterval(presenceTimer);
        bc?.postMessage({ type: "leave", peer: peerId });
      }
      bc?.close();
      if (channel && sbClient) {
        const client = sbClient;
        void client.removeChannel(channel).finally(() => client.realtime.disconnect());
      }
    },
  };
}
