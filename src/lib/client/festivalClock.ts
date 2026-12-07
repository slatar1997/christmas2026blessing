type Sample = { epoch: number; mark: number; received: number; latency: number };
let sample: Sample | undefined;
let pending: Promise<Sample> | undefined;

export function readFestivalClock() {
  return sample ? sample.epoch + performance.now() - sample.mark : 0;
}

export function syncFestivalClock(maxAge = 2500): Promise<Sample> {
  if (sample && performance.now() - sample.received < maxAge) return Promise.resolve(sample);
  if (pending) return pending;
  async function request(): Promise<Sample> {
    const sent = performance.now();
    const response = await fetch("/api/time", { cache: "no-store", signal: AbortSignal.timeout(4500) });
    if (!response.ok) throw new Error("Festival time unavailable");
    const data = await response.json();
    const received = performance.now();
    if (!Number.isFinite(data.nowMs)) throw new Error("Invalid festival time");
    return { epoch: data.nowMs, received, mark: (sent + received) / 2, latency: received - sent };
  }
  pending = request().then(async first => {
    sample = first;
    // A high RTT can include overloaded or asymmetric transport. Measure a second time
    // only when the uncertainty is large instead of making three requests on every entry.
    if (first.latency > 220) {
      const retry = await request().catch(() => null);
      if (retry && retry.latency < first.latency) sample = retry;
    }
    return sample;
  }).finally(() => { pending = undefined; });
  return pending;
}
