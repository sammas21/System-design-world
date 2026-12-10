"use client";
import Dexie, { type Table } from "dexie";
import type { PublicQuestion } from "@/content/types";

// IndexedDB stores for offline-first play.
// PendingSync: answers made without connectivity, replayed by sync.ts.
export interface PendingAttempt {
  clientAttemptId: string;
  questionId: string;
  selected: string;
  mode: "battle" | "revision" | "daily";
  sessionId: string | null;
  answeredAt: string;
  tries: number;
}

export interface CachedChapter {
  chapterId: string;
  questions: PublicQuestion[];
  version: string | null;
  downloaded: boolean; // explicitly downloaded vs. cached from a session
  savedAt: number;
}

export interface RecentArticle {
  articleId: string;
  viewedAt: number;
}

export interface KV {
  key: string;
  value: unknown;
}

class SqDb extends Dexie {
  pending!: Table<PendingAttempt, string>;
  chapters!: Table<CachedChapter, string>;
  recent!: Table<RecentArticle, string>;
  kv!: Table<KV, string>;
  constructor() {
    super("system-quest");
    this.version(1).stores({
      pending: "clientAttemptId, answeredAt",
      chapters: "chapterId, savedAt",
      recent: "articleId, viewedAt",
      kv: "key",
    });
  }
}

let _db: SqDb | null = null;
export function idb(): SqDb {
  _db ??= new SqDb();
  return _db;
}
