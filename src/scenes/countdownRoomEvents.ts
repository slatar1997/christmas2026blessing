import { MAX_FIREWORK_TEXT, MESSAGE_DURATION_MS, readFireworkText } from "./fireworkTextCues";

export const ROOM_LAUNCH_LEAD_MS = 1500;
export const ROOM_SEND_COOLDOWN_MS = 2500;
export const MESSAGE_START_MS = 400;

export type RoomFirework = { id: string; sender: string; seed: number; startedAt: number; message: string };
export type ScheduledFirework = RoomFirework & { endsAt: number };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const MAX_ROOM_QUEUE = 8;

export function readRoomFirework(value: unknown, now: number): RoomFirework | undefined {
  if (!value || typeof value !== "object" || !now) return;
  const { id, sender, seed, startedAt, message } = value as Partial<RoomFirework>;
  if (typeof id !== "string" || !uuid.test(id) || typeof sender !== "string" || !uuid.test(sender) ||
    typeof seed !== "number" || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff ||
    typeof startedAt !== "number" || !Number.isSafeInteger(startedAt) || startedAt < now - 2500 || startedAt > now + 4500 ||
    typeof message !== "string" || !message || message.length > MAX_FIREWORK_TEXT || readFireworkText(message) !== message) return;
  return { id, sender, seed, startedAt, message };
}

export function scheduleRoomFireworks(events: readonly RoomFirework[]): ScheduledFirework[] {
  const ordered = [...events].sort((a, b) => a.startedAt - b.startedAt || (a.id < b.id ? -1 : 1));
  const scheduled: ScheduledFirework[] = [];
  for (const event of ordered) {
    const startedAt = Math.max(event.startedAt, scheduled.at(-1)?.endsAt ?? 0);
    scheduled.push({ ...event, startedAt, endsAt: startedAt + MESSAGE_START_MS + MESSAGE_DURATION_MS });
  }
  return scheduled;
}

export function queueRoomFirework(events: RoomFirework[], event: RoomFirework, now: number): RoomFirework[] {
  const end = scheduleRoomFireworks(events).at(-1)?.endsAt ?? 0;
  const current = end > now ? events : [];
  if (current.length >= MAX_ROOM_QUEUE || current.some(entry => entry.id === event.id ||
    (entry.sender === event.sender && Math.abs(entry.startedAt - event.startedAt) < ROOM_SEND_COOLDOWN_MS))) return current;
  return [...current, event];
}
