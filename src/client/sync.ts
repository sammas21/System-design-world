"use client";
import { api } from "./api";
import { idb, type PendingAttempt } from "./offline-db";

interface SyncResult { clientAttemptId: string; ok: boolean; permanent?: boolean }

let running: Promise<number> | null = null;

/** Replays queued offline answers. Returns how many were accepted. */
export function flushPending(): Promise<number> {
  running ??= (async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return 0;
    const db = idb();
    const pending = await db.pending.orderBy("answeredAt").limit(100).toArray();
    if (!pending.length) return 0;
    const { results } = await api<{ results: SyncResult[] }>("/api/sync", {
      method: "POST",
      json: { attempts: pending.map(({ tries: _t, ...a }) => a) },
    });
    let accepted = 0;
    for (const r of results) {
      if (r.ok) accepted++;
      if (r.ok || r.permanent) await db.pending.delete(r.clientAttemptId);
      else await db.pending.update(r.clientAttemptId, { tries: (pending.find((p) => p.clientAttemptId === r.clientAttemptId)?.tries ?? 0) + 1 });
    }
    window.dispatchEvent(new CustomEvent("sq:synced", { detail: { accepted } }));
    return accepted;
  })().finally(() => (running = null));
  return running.catch(() => 0);
}

export async function queueAttempt(a: Omit<PendingAttempt, "tries">) {
  await idb().pending.put({ ...a, tries: 0 });
  // Ask the service worker to wake us when connectivity returns (Chromium).
  try {
    const reg = await navigator.serviceWorker?.ready;
    await (reg as ServiceWorkerRegistration & { sync?: { register(tag: string): Promise<void> } })?.sync?.register("sq-sync");
  } catch {}
}

export async function pendingCount(): Promise<number> {
  return idb().pending.count();
}
