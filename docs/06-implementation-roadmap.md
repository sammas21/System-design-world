# 6. Implementation Roadmap

Status legend: ✅ shipped in this MVP · 🟡 partially · ⏭️ next.

## Phase 1: Mobile PWA foundation ✅
App shell, bottom navigation, Home dashboard, vertical World map with lock/unlock/complete states, Chapter overview, manifest + icons + install prompt, service worker with shell/page caching, offline indicator, update notification, dark + light themes, responsive desktop layout (centred column, same interaction model).

## Phase 2: Learning & card engine ✅
Seven-round chapter flow (each round playable on its own), four-option question cards, server-side grading, left/right card animations, Correct/Wrong stacks, per-option explanations, real-world examples, related articles, Wrong Stack post-mortems with retry, Leitner revision scheduler, Revision Run, Daily Challenge, XP/levels/leagues/coins/streaks/stars/achievements, multi-signal mastery, guest → account claim, offline answer queue with idempotent sync.

Content in this drop (all original writing): 6 worlds and 33 chapters mapped to SDI Vol. 1 & 2 and the System Design Primer; **5 fully playable chapters** (Scale From Zero to Millions, Back-of-the-Envelope Estimation, Interview Framework, Rate Limiter, Consistent Hashing) with **41 questions** and **5 deep articles** covering all 15 required sections.

## Phase 3: Content engine 🟡 → ⏭️
- ✅ Article renderer (sections, tables → mobile cards, flow diagrams, code, callouts, Q&A), references with source type, search, bookmarks, recently viewed, offline chapter downloads.
- ⏭️ Markdown/MDX authoring pipeline + content linting (every article must have the 15 sections; every question must have 4 rationales).
- ⏭️ Expandable SVG diagrams with pinch-zoom; interactive demos (e.g. a live hash ring).
- ⏭️ Content drops for the remaining 28 chapters, one world at a time.

## Phase 4: Mini-games ⏭️
Requirement Detective (sort statements), Estimation Challenge (stepwise numeric input with tolerance bands), Architecture Builder (drag-and-wire canvas + load simulator), Database Detective, Cache Master, Bottleneck Hunt, Distributed Systems Arena. All reference topic IDs and feed `applicationScore` into mastery (currently 0, which caps mastery at 80 until these ship).

## Phase 5: Progression ⏭️
Skill tree view over topics, weekly challenges, league leaderboards (Redis sorted sets), streak freezes bought with coins, achievement tiers.

## Phase 6: Interview simulator ⏭️
Timed end-to-end scenarios per chapter (Round 7 Boss is the seed), rubric scoring (requirements, estimation, API/data, design, trade-offs, communication) and a detailed performance report.

## Platform work
- Move rate limiting and sessions cache to Redis when running more than one instance.
- Add Playwright mobile E2E (390×844) for the battle flow; Lighthouse PWA CI budget.
- Observability: ship JSON logs to a collector; dashboards for answer latency, sync failures, D1/D7 retention.
