# 1. Product Architecture

SYSTEM QUEST is a mobile-first PWA that teaches system design as a game. *Think. Design. Scale. Conquer.*

## Goals
1. **Return loop:** streaks, daily challenge, XP, levels, achievements, a world map with visible next steps.
2. **Real learning:** deep original articles, per-option explanations, a spaced-repetition Wrong Stack and mastery that needs evidence over time.

## Five independent engines

| Engine | Responsibility | Code |
|---|---|---|
| **Content** | Worlds, chapters, topics, articles, question bank. Typed data, no UI. | `src/content/*` |
| **Learning** | Chapter structure (7 rounds), prerequisites and unlock rules. | `src/engines/learning/*`, `src/content/curriculum.ts` |
| **Game** | Card Battle state machine (answering → submitting → revealed → next), stacks, scores. Pure reducer. | `src/engines/game/card-battle.ts`, `src/components/battle/*` |
| **Progression** | XP rules, levels, leagues, streaks, stars, achievements, mastery score. Pure functions. | `src/engines/progression/*` |
| **Revision** | Leitner-box scheduler for wrong cards, mastery transitions. | `src/engines/revision/scheduler.ts` |

Engines are plain TypeScript with no framework imports so they can be unit-tested (`npm test`) and reused by every game mode. The server composes them in `src/server/services/*`.

### Concept reuse
A *topic* (e.g. `t-ch-ring`, the consistent-hashing ring) is the unit of mastery. Questions, articles and future mini-games (Architecture Builder, Bottleneck Hunt, Interview Survival) all reference topic IDs, so progress made in any mode feeds the same mastery record.

## Runtime architecture

```
Browser (PWA)
 ├─ Next.js App Router UI (React 19, Tailwind 4, Framer Motion)
 ├─ Zustand (UI/game state)  ·  TanStack Query (server state)
 ├─ Dexie / IndexedDB: offline chapters, pending answers, recent reads
 └─ Service worker: shell + page caching, background-sync wake-up
        │  HTTPS (same-origin, httpOnly session cookie)
Next.js server (Node.js on Hostinger)
 ├─ Route handlers /api/*  → zod validation → rate limiter → services
 ├─ Services: game, progress, revision, achievements
 ├─ Boot: bundled SQL migrations + content sync (idempotent)
 └─ Prisma 7 (driver adapter) → MySQL/MariaDB
```

### Server authority
- The client never receives correct answers before submitting. `PublicQuestion` omits them; `/api/answers` grades, explains and rewards.
- The full explanation endpoint (`/api/revision/:id`) only responds after the player has attempted that question.
- XP, coins and achievements are written through a **reward ledger** with a unique `(userId, rewardKey)`; replayed or re-synced requests can't pay twice.
- Every answer carries a device-generated `clientAttemptId`; `(userId, clientAttemptId)` is unique, so offline sync is idempotent.

## Deviations from the preferred stack (and why)
| Preferred | Used | Reason |
|---|---|---|
| Vercel + managed PostgreSQL | Hostinger Node.js hosting + MySQL/MariaDB | User asked for Hostinger; its web hosting plans include MySQL, not managed Postgres. The Prisma schema is portable (switch `provider` + adapter). |
| Workbox | Hand-written service worker (`scripts/sw.template.js`) implementing the same strategies (network-first pages, cache-first hashed assets, SWR images, no API caching) | Next 16 builds with Turbopack; Workbox/Serwist webpack plugins add build risk on a managed host. The SW is ~120 lines and versioned per build. |
| `prisma migrate deploy` | Migrations bundled at build and applied on first request under a MySQL `GET_LOCK` | Hostinger runs build → start without a release step. |
| Redis-backed rate limiting | In-process token buckets | Single Node process on this plan. Swap for Redis when scaling out. |
