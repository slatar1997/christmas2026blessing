import type { WishChange } from "@/lib/client/realtime";
import type { PublicWish } from "./wishes";

export type WishCelebration = { key: string; anchor: number; wishes: PublicWish[] };

const BATCH_LIMIT = 40;
const QUEUE_LIMIT = 3;
const DISPLAY_MS = 3800;

export function createWishCelebrations(locationId: string, show: (activity: WishCelebration | null) => void,
  isOwn: (id: string, wish?: PublicWish) => boolean) {
  const seen = new Set<string>();
  const pending = new Map<string, number>();
  const invalidated = new Set<string>();
  const queue: WishCelebration[] = [];
  let current: WishCelebration | null = null;
  let serial = 0;
  let connected = false;
  let gatherTimer: number | undefined;
  let displayTimer: number | undefined;
  let request: AbortController | undefined;

  function displayNext() {
    if (!connected || document.hidden || current) return;
    const activity = queue.shift();
    if (!activity) return;
    current = activity;
    show(activity);
    displayTimer = window.setTimeout(() => {
      current = null;
      show(null);
      displayNext();
    }, DISPLAY_MS);
  }

  function clear() {
    window.clearTimeout(gatherTimer);
    window.clearTimeout(displayTimer);
    gatherTimer = undefined;
    request?.abort();
    request = undefined;
    pending.clear();
    invalidated.clear();
    queue.length = 0;
    if (current) show(null);
    current = null;
  }

  function enqueue(wishes: PublicWish[]) {
    if (!wishes.length) return;
    const append = (group: PublicWish[]) => {
      queue.push({ key: String(++serial), anchor: group[0].anchor_index, wishes: group });
    };
    const room = QUEUE_LIMIT - queue.length;
    if (wishes.length <= room) wishes.forEach(wish => append([wish]));
    else {
      const singles = Math.max(0, room - 1);
      wishes.slice(0, singles).forEach(wish => append([wish]));
      const rest = wishes.slice(singles);
      if (room > 0) append(rest);
      else {
        const last = queue[queue.length - 1];
        last.wishes = [...last.wishes, ...rest].slice(-BATCH_LIMIT);
        last.anchor = last.wishes[0].anchor_index;
      }
    }
    displayNext();
  }

  async function flush() {
    gatherTimer = undefined;
    if (!connected || document.hidden || request || !pending.size) return;
    const batch = new Map(pending);
    pending.clear();
    const controller = new AbortController();
    request = controller;
    try {
      const query = new URLSearchParams({ locationId, view: "visible", ids: [...batch.keys()].join(",") });
      const response = await fetch("/api/wishes?" + query, {
        cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]),
      });
      if (!response.ok) return;
      const { wishes }: { wishes: PublicWish[] } = await response.json();
      if (controller.signal.aborted || document.hidden || !connected) return;
      const publicById = new Map(wishes.map(wish => [wish.id, wish]));
      enqueue([...batch].flatMap(([id, anchor]) => {
        const wish = publicById.get(id);
        return wish?.location_id === locationId && wish.anchor_index === anchor && !invalidated.has(id) && !isOwn(id, wish) ? [wish] : [];
      }));
    } catch { /* A late or failed verification does not replay the event. */ }
    finally {
      if (request === controller) {
        batch.forEach((_, id) => invalidated.delete(id));
        request = undefined;
        if (pending.size) schedule();
      }
    }
  }

  function schedule() {
    if (!request && gatherTimer === undefined) gatherTimer = window.setTimeout(flush, 420);
  }

  return {
    setConnected(value: boolean) { connected = value; if (!value) clear(); },
    clear,
    created({ id, anchor, committedAt }: WishChange) {
      if (!connected || document.hidden || !id || anchor === undefined || seen.has(id) || isOwn(id)) return;
      if (committedAt && Date.now() - Date.parse(committedAt) > 20000) return;
      seen.add(id);
      if (seen.size > 128) {
        const oldest = seen.values().next().value;
        if (oldest) seen.delete(oldest);
      }
      if (pending.size < BATCH_LIMIT) pending.set(id, anchor);
      schedule();
    },
    remove(id: string) {
      if (request && seen.has(id) && invalidated.size < BATCH_LIMIT) invalidated.add(id);
      pending.delete(id);
      for (let i = queue.length - 1; i >= 0; i--) {
        const group = queue[i].wishes.filter(wish => wish.id !== id);
        if (!group.length) queue.splice(i, 1);
        else queue[i] = { ...queue[i], anchor: group[0].anchor_index, wishes: group };
      }
      if (!current?.wishes.some(wish => wish.id === id)) return;
      const group = current.wishes.filter(wish => wish.id !== id);
      if (group.length) {
        current = { ...current, anchor: group[0].anchor_index, wishes: group };
        show(current);
      } else {
        window.clearTimeout(displayTimer);
        current = null;
        show(null);
        displayNext();
      }
    },
  };
}
