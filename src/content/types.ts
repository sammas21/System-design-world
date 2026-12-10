// Content Engine types. Content is data: worlds, chapters, topics, articles and
// questions are authored as typed modules under src/content and never mixed
// with UI code. The same topic can be referenced by many games.

export type RoundKey =
  | "requirements"
  | "estimation"
  | "api-data"
  | "high-level"
  | "deep-dive"
  | "bottleneck"
  | "boss";

export const ROUNDS: { key: RoundKey; title: string; short: string; icon: string }[] = [
  { key: "requirements", title: "Requirement Gathering", short: "Requirements", icon: "🧭" },
  { key: "estimation", title: "Back-of-the-Envelope Estimation", short: "Estimation", icon: "🧮" },
  { key: "api-data", title: "API & Data Model", short: "API & Data", icon: "🗂️" },
  { key: "high-level", title: "High-Level Design", short: "High-Level", icon: "🏗️" },
  { key: "deep-dive", title: "Deep Dive", short: "Deep Dive", icon: "🔬" },
  { key: "bottleneck", title: "Bottleneck Hunt", short: "Bottlenecks", icon: "🐞" },
  { key: "boss", title: "Boss Challenge", short: "Boss", icon: "👑" },
];

/** Where a piece of knowledge comes from. Keeps book mapping honest. */
export type SourceKind = "book" | "primer" | "original";

export interface Reference {
  kind: SourceKind;
  label: string; // e.g. "System Design Interview Vol. 1, Ch. 1"
  url?: string;
}

export interface BookRef {
  volume: 1 | 2;
  chapter: number;
  title: string;
}

export interface World {
  id: string;
  sequence: number;
  title: string;
  subtitle: string;
  description: string;
  accent: "blue" | "violet" | "cyan" | "amber" | "rose" | "emerald";
  chapterIds: string[];
}

export interface TopicDef {
  id: string;
  title: string;
  description: string;
  articleId?: string;
}

export interface Chapter {
  id: string;
  worldId: string;
  sequence: number;
  title: string;
  summary: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  prerequisites: string[];
  book?: BookRef;
  primerTopics?: string[];
  playable: boolean;
  topics: TopicDef[];
  /** One-paragraph business problem shown at the start of Round 1. */
  scenario?: string;
}

// ───── Article blocks ─────

export type Block =
  | { type: "p"; text: string }
  | { type: "list"; items: string[]; ordered?: boolean }
  | { type: "code"; lang: string; code: string; caption?: string }
  | { type: "table"; headers: string[]; rows: string[][]; caption?: string }
  | { type: "flow"; title?: string; steps: string[]; caption?: string }
  | { type: "callout"; tone: "info" | "tip" | "warn"; text: string }
  | { type: "qa"; q: string; a: string };

export type ArticleSectionKey =
  | "what"
  | "why"
  | "problem"
  | "internals"
  | "architecture"
  | "approaches"
  | "advantages"
  | "disadvantages"
  | "tradeoffs"
  | "failures"
  | "use-cases"
  | "interview"
  | "mistakes"
  | "related"
  | "further";

export const ARTICLE_SECTION_TITLES: Record<ArticleSectionKey, string> = {
  what: "What is it?",
  why: "Why is it required?",
  problem: "What problem does it solve?",
  internals: "How does it work internally?",
  architecture: "Architecture & data flow",
  approaches: "Different approaches",
  advantages: "Advantages",
  disadvantages: "Disadvantages",
  tradeoffs: "Trade-offs",
  failures: "Failure scenarios",
  "use-cases": "Real-world use cases",
  interview: "Interview questions",
  mistakes: "Common mistakes",
  related: "Related concepts",
  further: "Further reading",
};

export interface ArticleSection {
  key: ArticleSectionKey;
  blocks: Block[];
}

export interface Article {
  id: string;
  topicId: string;
  chapterId: string;
  title: string;
  dek: string;
  readMinutes: number;
  tags: string[];
  sections: ArticleSection[];
  references: Reference[];
  relatedArticleIds?: string[];
}

// ───── Questions (server-only: contain answers) ─────

export interface QuestionOption {
  id: "a" | "b" | "c" | "d";
  text: string;
  /** Why this option is right or wrong. Shown only after answering. */
  why: string;
}

export interface QuestionDef {
  id: string;
  chapterId: string;
  topicId: string;
  round: RoundKey;
  difficulty: 1 | 2 | 3;
  prompt: string;
  /** Optional context shown above the prompt (a scenario, numbers, a snippet). */
  context?: string;
  options: [QuestionOption, QuestionOption, QuestionOption, QuestionOption];
  correct: QuestionOption["id"];
  explanation: string;
  realWorld: string;
  articleId?: string;
  sources: Reference[];
}

/** What the client may see before answering. No correct answer, no rationale. */
export interface PublicQuestion {
  id: string;
  chapterId: string;
  topicId: string;
  round: RoundKey;
  difficulty: number;
  prompt: string;
  context?: string;
  options: { id: string; text: string }[];
}
