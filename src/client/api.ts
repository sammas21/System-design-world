"use client";
// Thin fetch wrapper. Creates a guest session on first use so every player
// has server-side progress from their first tap.

export class ApiError extends Error {
  constructor(public status: number, public code: string, message?: string) {
    super(message ?? code);
  }
}

const tz = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
};

let guestPromise: Promise<void> | null = null;
function ensureGuest(): Promise<void> {
  guestPromise ??= fetch("/api/auth/guest", { method: "POST", headers: { "x-timezone": tz() }, credentials: "same-origin" })
    .then((r) => {
      if (!r.ok) throw new ApiError(r.status, "guest_failed");
    })
    .finally(() => setTimeout(() => (guestPromise = null), 1000));
  return guestPromise;
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}, retried = false): Promise<T> {
  const { json, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(path, {
      ...rest,
      credentials: "same-origin",
      headers: { ...(json !== undefined ? { "content-type": "application/json" } : {}), "x-timezone": tz(), ...(rest.headers ?? {}) },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new ApiError(0, "network", "You appear to be offline.");
  }
  if (res.status === 401 && !retried && !path.startsWith("/api/auth/")) {
    await ensureGuest();
    return api<T>(path, init, true);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.error ?? "error", body.message);
  return body as T;
}

export const isOfflineError = (e: unknown) => e instanceof ApiError && (e.status === 0 || e.status === 503);

export function newId(): string {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}
