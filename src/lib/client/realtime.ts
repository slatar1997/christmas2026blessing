"use client";

import { createClient, type RealtimeChannel } from "@supabase/supabase-js";

export interface SceneRealtimeHandlers {
  onOnlineCount: (count: number) => void;
  onWishesChanged?: () => void;
  onWishSubscription?: () => void;
  onFireworkBurst?: (payload: { sender?: string }) => void;
}

export interface SceneRealtimeConnection {
  sendWishBroadcast: () => void;
  sendFireworkBurst: (sender?: string) => void;
  close: () => void;
}

export function connectSceneRealtime(
  channelKey: string,
  locationId: string,
  handlers: SceneRealtimeHandlers
): SceneRealtimeConnection {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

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
      if (msg.type === "firework") handlers.onFireworkBurst?.({ sender: msg.sender });
    };
  }

  let channel: RealtimeChannel | null = null;
  let sbClient: ReturnType<typeof createClient> | null = null;

  if (url && anonKey) {
    sbClient = createClient(url, anonKey);
    const presenceKey =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `guest-${Math.random().toString(36).slice(2)}`;

    channel = sbClient.channel(`room:${channelKey}`, {
      config: { presence: { key: presenceKey } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        if (!channel) return;
        const state = channel.presenceState();
        const count = Object.keys(state).length;
        handlers.onOnlineCount(Math.max(1, count));
      })
      .on("broadcast", { event: "firework" }, ({ payload }) => {
        handlers.onFireworkBurst?.({ sender: payload?.sender });
      });

    if (handlers.onWishesChanged) {
      channel.on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "wishes",
          filter: `location_id=eq.${locationId}`,
        },
        () => handlers.onWishesChanged?.()
      );
    }

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED" && channel) {
        handlers.onWishSubscription?.();
        await channel.track({ online_at: new Date().toISOString() });
      }
    });
  } else {
    handlers.onOnlineCount(1);
  }

  return {
    sendWishBroadcast() {
      // The database supplies cross-device events when Realtime is configured.
      if (!url || !anonKey) bc?.postMessage({ type: "wish" });
    },
    sendFireworkBurst(sender) {
      bc?.postMessage({ type: "firework", sender });
      channel?.send({ type: "broadcast", event: "firework", payload: { sender } });
    },
    close() {
      bc?.close();
      if (channel && sbClient) {
        sbClient.removeChannel(channel);
      }
    },
  };
}
