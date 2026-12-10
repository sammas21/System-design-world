"use client";
import { create } from "zustand";

export type ThemePref = "dark" | "light" | "system";

function applyTheme(pref: ThemePref) {
  const t = pref === "system" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : pref;
  document.documentElement.dataset.theme = t;
  const meta = document.querySelector('meta[name="theme-color"]:not([media])') ?? (() => {
    const m = document.createElement("meta");
    m.name = "theme-color";
    document.head.appendChild(m);
    return m;
  })();
  meta.setAttribute("content", t === "light" ? "#f3f5ff" : "#070a19");
}

interface Toast { id: number; icon: string; title: string; body?: string }

interface UiState {
  theme: ThemePref;
  setTheme: (t: ThemePref) => void;
  initTheme: () => void;
  online: boolean;
  setOnline: (v: boolean) => void;
  pending: number;
  setPending: (n: number) => void;
  updateReady: boolean;
  setUpdateReady: (v: boolean) => void;
  installPrompt: (Event & { prompt: () => Promise<void> }) | null;
  setInstallPrompt: (e: UiState["installPrompt"]) => void;
  toasts: Toast[];
  toast: (t: Omit<Toast, "id">) => void;
  dismiss: (id: number) => void;
}

let toastId = 0;

export const useUi = create<UiState>((set, get) => ({
  theme: "dark",
  setTheme: (theme) => {
    localStorage.setItem("sq-theme", theme);
    applyTheme(theme);
    set({ theme });
  },
  initTheme: () => {
    const theme = (localStorage.getItem("sq-theme") as ThemePref) || "dark";
    applyTheme(theme);
    set({ theme });
    matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
      if (get().theme === "system") applyTheme("system");
    });
  },
  online: true,
  setOnline: (online) => set({ online }),
  pending: 0,
  setPending: (pending) => set({ pending }),
  updateReady: false,
  setUpdateReady: (updateReady) => set({ updateReady }),
  installPrompt: null,
  setInstallPrompt: (installPrompt) => set({ installPrompt }),
  toasts: [],
  toast: (t) => {
    const id = ++toastId;
    set({ toasts: [...get().toasts, { ...t, id }] });
    setTimeout(() => get().dismiss(id), 4000);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((x) => x.id !== id) }),
}));
