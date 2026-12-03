"use client";

import { createClient, type RealtimeChannel } from "@supabase/supabase-js";

export interface SceneRealtimeHandlers {
  onOnlineCount: (count: number) => void;
  onWishAdded?: (wish: {
    id: string;
    anchor: number;
    ornament: string;
    sender?: string;
    text: string;
  }) => void;
  onFireworkBurst?: (payload: { sender?: string }) => void;
}

export interface SceneRealtimeConnection {
  sendWishBroadcast: (wish: {
    id: string;
    anchor: number;
    ornament: string;
    sender?: string;
    text: string;
  }) => void;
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
      if (msg.type === "wish" && msg.wish) handlers.onWishAdded?.(msg.wish);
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
      .on("broadcast", { event: "wish" }, ({ payload }) => {
        if (payload?.wish) handlers.onWishAdded?.(payload.wish);
      })
      .on("broadcast", { event: "firework" }, ({ payload }) => {
        handlers.onFireworkBurst?.({ sender: payload?.sender });
      })
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "wishes",
          filter: `location_id=eq.${locationId}`,
        },
        (payload) => {
          const row = payload.new as {
            id?: string;
            anchor_index?: number;
            ornament_type?: string;
            sender_name?: string | null;
            message?: string;
          };
          if (row?.id && typeof row.anchor_index === "number" && row.message) {
            handlers.onWishAdded?.({
              id: row.id,
              anchor: row.anchor_index,
              ornament: row.ornament_type ?? "starlight",
              sender: row.sender_name ?? undefined,
              text: row.message,
            });
          }
        }
      )
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED" && channel) {
          await channel.track({ online_at: new Date().toISOString() });
        }
      });
  } else {
    handlers.onOnlineCount(1);
  }

  return {
    sendWishBroadcast(wish) {
      bc?.postMessage({ type: "wish", wish });
      channel?.send({ type: "broadcast", event: "wish", payload: { wish } });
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
