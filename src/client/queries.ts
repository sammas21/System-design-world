"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { PublicQuestion } from "@/content/types";
import { api } from "./api";

export interface PublicUser {
  id: string;
  username: string | null;
  displayName: string;
  isGuest: boolean;
  xp: number;
  level: number;
  coins: number;
  streak: number;
  longestStreak: number;
  lastActiveDay: string | null;
  activeToday?: boolean;
}

export interface Me {
  user: PublicUser;
  level: { level: number; current: number; needed: number; pct: number };
  league: string;
  chapters: { chapterId: string; status: string; stars: number; bestAccuracy: number; completedRounds: string[]; updatedAt: string }[];
  achievements: { id: string; title: string; description: string; icon: string; rewardXp: number; rewardCoins: number; target: number; progress: number; earnedAt: string | null }[];
  mastery: { topicId: string; score: number; correct: number; wrong: number; lastReviewedAt: string | null }[];
  revision: { wrong: number; learning: number; mastered: number; due: number };
  bookmarks: string[];
  downloads: { chapterId: string; version: string; at: string }[];
  stats: { answers: number; correct: number; accuracy: number; sessions: number };
  daily: { id: string; completed: boolean; correct: number | null };
}

export interface Reveal {
  questionId: string;
  selected: string;
  correct: string;
  isCorrect: boolean;
  explanation: string;
  whySelected: string;
  options: { id: string; text: string; why: string }[];
  realWorld: string;
  articleId: string | null;
  xpAwarded: number;
  duplicate: boolean;
  revisionStatus?: string | null;
  achievements: { id: string; title: string; icon: string; rewardXp: number; rewardCoins: number }[];
  user: PublicUser;
}

export interface RevisionItem {
  questionId: string;
  status: "wrong" | "learning" | "mastered";
  box: number;
  dueAt: string;
  due: boolean;
  wrongCount: number;
  lastSelected: string | null;
  prompt: string;
  question: PublicQuestion;
  chapterId: string;
  chapterTitle: string;
  topicTitle: string;
}

export interface RevisionDetail {
  question: PublicQuestion;
  selected: string;
  wrongSelected: string | null;
  correct: string;
  explanation: string;
  options: { id: string; text: string; why: string }[];
  realWorld: string;
  sources: { kind: string; label: string; url?: string }[];
  article: { id: string; title: string; readMinutes: number } | null;
  chapterTitle: string;
  topicTitle: string;
  status: string;
  box: number;
  dueAt: string | null;
  history: { selected: string; isCorrect: boolean; at: string; mode: string }[];
}

const ME_CACHE = "sq-me-cache";

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const me = await api<Me>("/api/me");
      try {
        localStorage.setItem(ME_CACHE, JSON.stringify(me));
      } catch {}
      return me;
    },
    // Offline: show the last known profile instead of an empty screen.
    placeholderData: () => {
      if (typeof window === "undefined") return undefined;
      try {
        const raw = localStorage.getItem(ME_CACHE);
        return raw ? (JSON.parse(raw) as Me) : undefined;
      } catch {
        return undefined;
      }
    },
    staleTime: 15_000,
  });
}

export function useRefreshMe() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["me"] });
}

export function useRevisionList() {
  return useQuery({
    queryKey: ["revision"],
    queryFn: () => api<{ items: RevisionItem[] }>("/api/revision").then((r) => r.items),
  });
}

export function useRevisionDetail(questionId: string | null) {
  return useQuery({
    queryKey: ["revision", questionId],
    queryFn: () => api<RevisionDetail>(`/api/revision/${questionId}`),
    enabled: !!questionId,
  });
}
