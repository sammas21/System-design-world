"use client";
import { articlesOfChapter } from "@/content";
import type { PublicQuestion } from "@/content/types";
import { api } from "./api";
import { idb } from "./offline-db";

export const OFFLINE_CACHE = "sq-offline-v1";

/** Downloads a chapter package (answer-free questions) and caches its pages for offline use. */
export async function downloadChapter(chapterId: string) {
  const pkg = await api<{ chapterId: string; version: string; questions: PublicQuestion[] }>("/api/downloads", { method: "POST", json: { chapterId } });
  await idb().chapters.put({ chapterId, questions: pkg.questions, version: pkg.version, downloaded: true, savedAt: Date.now() });
  if ("caches" in window) {
    const cache = await caches.open(OFFLINE_CACHE);
    const urls = [`/chapters/${chapterId}`, `/play/battle/${chapterId}`, ...articlesOfChapter(chapterId).map((a) => `/learn/${a.id}`)];
    await Promise.allSettled(urls.map((u) => cache.add(u)));
  }
  return pkg;
}

export async function removeDownload(chapterId: string) {
  await idb().chapters.update(chapterId, { downloaded: false });
}
