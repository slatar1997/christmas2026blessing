"use client";

import { useCallback, useEffect, useState } from "react";
import type { PublicWish, WishesPage } from "./wishes";

export function CommunityWishes({ locationId }: { locationId: string }) {
  const [wishes, setWishes] = useState<PublicWish[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPage = useCallback(async (after: string | null, signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    const query = new URLSearchParams({ locationId, view: "history" });
    if (after) query.set("cursor", after);

    try {
      const response = await fetch(`/api/wishes?${query}`, { cache: "no-store", signal });
      if (!response.ok) throw new Error();
      const page: WishesPage = await response.json();
      if (signal?.aborted) return;
      if (!page.configured) {
        setError("ระบบคำอวยพรชุมชนยังไม่พร้อมใช้งาน");
        return;
      }
      setWishes((current) => after ? [...current, ...page.wishes] : page.wishes);
      setCursor(page.nextCursor);
    } catch {
      if (!signal?.aborted) setError("โหลดคำอวยพรไม่สำเร็จ");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [locationId]);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) void loadPage(null, controller.signal);
    });
    return () => controller.abort();
  }, [loadPage]);

  return (
    <div className="flex flex-col gap-3" aria-busy={loading}>
      {wishes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {wishes.map((wish) => (
            <li key={wish.id} className="rounded-xl border border-[var(--border)] bg-[var(--raised)] p-3 text-sm text-[var(--text)]">
              <p className="whitespace-pre-wrap break-words">{wish.message}</p>
              {wish.sender_name && (
                <p className="mt-1 break-words text-xs font-semibold text-[var(--action)]">จาก {wish.sender_name}</p>
              )}
            </li>
          ))}
        </ul>
      )}
      {loading && <p role="status" className="text-sm text-[var(--muted)]">กำลังโหลดคำอวยพร…</p>}
      {!loading && !error && wishes.length === 0 && (
        <p className="text-sm text-[var(--muted)]">ยังไม่มีคำอวยพรในพื้นที่นี้ ลองแขวนคำอวยพรแรกบนต้นไม้ได้เลย</p>
      )}
      {error && <p role="status" className="text-sm text-[var(--error)]">{error}</p>}
      {(cursor || error) && (
        <button
          type="button"
          disabled={loading}
          onClick={() => void loadPage(cursor)}
          className="min-h-11 self-start rounded-xl border border-[var(--border)] bg-[var(--raised)] px-4 text-sm font-semibold hover:border-[var(--action)] disabled:opacity-50"
        >
          {error ? "ลองใหม่" : "ดูเพิ่ม"}
        </button>
      )}
    </div>
  );
}
