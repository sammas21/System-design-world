# 5. PWA Technical Architecture

## Installability
- `src/app/manifest.ts` → `/manifest.webmanifest`: name, `display: standalone`, portrait, theme/background colours, 192/512 icons + maskable icon, shortcuts (Daily Challenge, Wrong Stack).
- Apple: `apple-touch-icon`, `apple-mobile-web-app-capable`, translucent status bar, `viewport-fit=cover`.
- Install prompt: `beforeinstallprompt` is captured into the UI store and surfaced as an **Install** card on Home/Profile; iOS users get “Share → Add to Home Screen” guidance.

## Service worker (`scripts/sw.template.js` → `public/sw.js`, versioned per build)
| Request | Strategy | Cache |
|---|---|---|
| `/_next/static/*` (hashed) | cache-first | `sq-static-v1` |
| icons / images | stale-while-revalidate | `sq-images-v1` |
| page navigations | network-first (6 s timeout) → cached page → `/offline` | `sq-pages-{version}` |
| RSC payloads (client-side nav) | network-first → cache | `sq-pages-{version}` |
| explicitly downloaded chapters | precached on demand | `sq-offline-v1` |
| `/api/*` | **never cached** (private data stays out of Cache Storage; responses also send `Cache-Control: private, no-store`) | – |

Install precaches the app shell (`/`, `/worlds`, `/play`, `/learn`, `/profile`, `/revision`, `/offline`, manifest, icons). Old versioned caches are deleted on activate.

### Update notification
A new deploy produces a new `sw.js`. The new worker installs and **waits**; the app shows “A new version is ready → Update”. Tapping posts `SKIP_WAITING`; on `controllerchange` the page reloads once. The app also polls `reg.update()` every 30 minutes.

## Offline data (IndexedDB via Dexie, `src/client/offline-db.ts`)
| Store | Contents |
|---|---|
| `chapters` | answer-free question decks per chapter (cached on every battle start; `downloaded=true` when the user taps **Download for offline**) |
| `pending` | answers made offline (PendingSync) |
| `recent` | recently viewed article IDs |

Articles are statically generated pages, so once visited or downloaded they are readable offline; the article content is also bundled into the Learn library for search.

## Offline play & sync
1. Battle start online: session created, deck saved to IndexedDB. Offline: deck loaded from IndexedDB, no session.
2. Answering offline: the attempt (with a random `clientAttemptId` and `answeredAt`) goes to `pending`; the card drops into a **pending** pile with “Saved offline, graded when you reconnect”. Correct answers are *not* revealed offline because the client never holds them.
3. A banner shows “Offline: progress is saved on this device (n to sync)”.
4. Reconnection triggers `flushPending()` from the `online` event, app start, or the service worker’s Background Sync (`sync` tag `sq-sync`, Chromium). Batches go to `/api/sync`.
5. The server replays each attempt through the same `submitAnswer` path. Duplicate keys return the stored result; permanently invalid attempts are dropped; transient failures stay queued with a retry counter. XP, achievements and mastery are computed **server-side**, so conflicts resolve to the server’s view.

## Security notes
- Session: 256-bit random token in an `httpOnly`, `Secure`, `SameSite=Lax` cookie; only its SHA-256 is stored. 180-day expiry.
- CSRF: same-origin `Origin` check on every non-GET API request, on top of SameSite.
- Rate limiting: token buckets per IP and per user, per endpoint class (`src/server/rate-limit.ts`), 429 + `Retry-After`.
- Passwords: scrypt (N=16384, r=8, p=1), constant-time comparison.
- Security headers: `nosniff`, `X-Frame-Options: DENY`, strict referrer policy, restrictive permissions policy.
- Structured JSON logs for API errors and boot (`src/server/log.ts`).
