"use client";
import { useUi } from "./stores";
import { flushPending, pendingCount } from "./sync";

let waiting: ServiceWorker | null = null;

export function applyUpdate() {
  if (!waiting) return location.reload();
  waiting.postMessage({ type: "SKIP_WAITING" });
}

export async function registerPwa() {
  const ui = useUi.getState();
  const refreshPending = async () => ui.setPending(await pendingCount());

  ui.setOnline(navigator.onLine);
  window.addEventListener("online", async () => {
    useUi.getState().setOnline(true);
    await flushPending();
    await refreshPending();
  });
  window.addEventListener("offline", () => useUi.getState().setOnline(false));
  window.addEventListener("sq:synced", refreshPending);
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    useUi.getState().setInstallPrompt(e as never);
  });

  await refreshPending();
  if (navigator.onLine) flushPending().then(refreshPending);

  if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
  try {
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    const track = (w: ServiceWorker | null) => {
      if (!w) return;
      w.addEventListener("statechange", () => {
        if (w.state === "installed" && navigator.serviceWorker.controller) {
          waiting = w;
          useUi.getState().setUpdateReady(true);
        }
      });
    };
    if (reg.waiting && navigator.serviceWorker.controller) {
      waiting = reg.waiting;
      useUi.getState().setUpdateReady(true);
    }
    track(reg.installing);
    reg.addEventListener("updatefound", () => track(reg.installing));
    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloaded) return;
      reloaded = true;
      location.reload();
    });
    navigator.serviceWorker.addEventListener("message", (e) => {
      if (e.data?.type === "SYNC") flushPending().then(refreshPending);
    });
    setInterval(() => reg.update().catch(() => {}), 30 * 60_000);
  } catch {}
}
