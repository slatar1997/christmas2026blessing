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
  onFireworkBurst?: (payload: unknown) => void;
}

export interface SceneRealtimeConnection {
  sendWishBroadcast: () => void;
  sendFireworkBurst: (payload: object) => Promise<boolean>;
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
  const isCountdownRoom = Boolean(handlers.onFireworkBurst);
  let retry: number | undefined;
  let closed = false;
  let lastRevision = 0;
  handlers.onConnectionState?.(!navigator.onLine ? "offline" : localPresence ? "unavailable" : "connecting");

  // Fallback BroadcastChannel for same-origin tab sync when public Realtime keys are not set
  const bc =
    !isCountdownRoom && typeof BroadcastChannel !== "undefined"
      ? new BroadcastChannel(`christmas2027:${channelKey}`)
      : null;

  if (bc) {
    bc.onmessage = (event) => {
      const msg = event.data;
      if (!msg || typeof msg !== "object") return;
      if (msg.type === "wish") handlers.onWishesChanged?.();
    };
  }

  let channel: RealtimeChannel | null = null;
  let sbClient: ReturnType<typeof createClient> | null = null;

  if (url && anonKey) {
    sbClient = createClient(url, anonKey, isCountdownRoom ? {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    } : undefined);
    joinChannel(sbClient);
  }

  function joinChannel(client: ReturnType<typeof createClient>) {
    const presenceKey = isCountdownRoom ? crypto.randomUUID() : getBrowserPresenceKey();

    const joinedChannel = client.channel(`room:${channelKey}`, {
      config: {
        presence: { key: presenceKey },
        ...(isCountdownRoom ? { broadcast: { ack: true, self: true } } : {}),
      },
    });

    channel = joinedChannel;
    joinedChannel
      .on("presence", { event: "sync" }, () => {
        if (closed || channel !== joinedChannel || joinedChannel.state !== "joined" || !client.realtime.isConnected()) return;
        const state = joinedChannel.presenceState();
        const count = Object.keys(state).length;
        if (presenceKey) handlers.onOnlineCount?.(count);
      })
      .on("broadcast", { event: "firework" }, ({ payload }) => {
        if (!closed && channel === joinedChannel && joinedChannel.state === "joined" && client.realtime.isConnected()) handlers.onFireworkBurst?.(payload);
      });

    if (handlers.onWishesChanged || handlers.onVisibilityChanged) {
      joinedChannel.on("postgres_changes",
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

    joinedChannel.subscribe((status) => {
      if (closed || channel !== joinedChannel) return;
      if (status === "SUBSCRIBED") {
        handlers.onConnectionState?.(navigator.onLine ? "connected" : "offline");
        handlers.onWishSubscription?.();
        if (handlers.onOnlineCount && presenceKey) void joinedChannel.track({ online_at: new Date().toISOString() });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        handlers.onConnectionState?.(navigator.onLine ? "reconnecting" : "offline");
        if (isCountdownRoom) handlers.onOnlineCount?.(0);
        // Phoenix automatically rejoins errored channels. A closed channel was
        // removed from the client and must be created again.
        if (isCountdownRoom && status === "CLOSED") {
          channel = null;
          retry = window.setTimeout(() => {
            if (!closed && navigator.onLine && !channel) joinChannel(client);
          }, 1500);
        }
      }
    });
  }

  function onNetworkResume() {
    const connected = channel?.state === "joined" && sbClient?.realtime.isConnected();
    handlers.onConnectionState?.(connected ? "connected" : localPresence ? "unavailable" : "reconnecting");
    if (isCountdownRoom && sbClient) {
      if (!channel) joinChannel(sbClient);
      else if (!connected) sbClient.realtime.connect();
      else handlers.onOnlineCount?.(Object.keys(channel.presenceState()).length);
    }
  }
  function onNetworkLoss() {
    handlers.onOnlineCount?.(0);
    handlers.onConnectionState?.("offline");
  }
  window.addEventListener("online", onNetworkResume);
  if (isCountdownRoom) window.addEventListener("offline", onNetworkLoss);

  return {
    sendWishBroadcast() {
      // The database supplies cross-device events when Realtime is configured.
      if (localPresence || !sbClient?.realtime.isConnected()) bc?.postMessage({ type: "wish" });
    },
    async sendFireworkBurst(payload) {
      if (closed || !navigator.onLine || channel?.state !== "joined" || !sbClient?.realtime.isConnected()) return false;
      try {
        return await channel.send({ type: "broadcast", event: "firework", payload }, { timeout: 4000 }) === "ok";
      } catch {
        return false;
      }
    },
    close() {
      closed = true;
      window.removeEventListener("online", onNetworkResume);
      window.removeEventListener("offline", onNetworkLoss);
      window.clearTimeout(retry);
      bc?.close();
      if (channel && sbClient) {
        const client = sbClient;
        void client.removeChannel(channel).finally(() => client.realtime.disconnect());
      } else sbClient?.realtime.disconnect();
    },
  };
}
