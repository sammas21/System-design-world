# 2. Mobile Information Architecture

Primary viewport 390 × 844, portrait, one-handed use. Five bottom-nav destinations; games run full-screen without the nav.

```
Home  ─ level/XP · streak week · journey ring · CONTINUE LEARNING (primary CTA)
      ─ Daily Challenge · Wrong Stack (due count) · recommended article · recent achievements · install card
Worlds ─ vertical world map: 6 world banners, zig-zag chapter nodes
       │  states: completed (gold + stars) · unlocked · current (pulsing "NEXT") · locked · coming soon
       └─ Chapter overview: book mapping, scenario, 7 rounds (each playable), topics + mastery, articles,
          Download for offline, sticky "Start Card Battle"
Play  ─ Daily Challenge hero · 10 game modes with description + difficulty
      ├─ Card Battle (full screen)  /play/battle/:chapter[?round=]
      ├─ Revision Run (full screen) /play/revision
      ├─ Daily Challenge            /play/daily
      └─ Wrong Stack list + card post-mortems  /revision, /revision/:question
Learn ─ search (articles, topics, chapters) · recently viewed · weak concepts · bookmarks ·
        downloaded chapters · library grouped by world with 📘 book / 🧭 primer / ✨ original markers
      └─ Article reader /learn/:article (15 collapsible sections, sticky TOC chips, bookmark)
Profile ─ avatar, level, league · streak / XP / coins tiles · badges · achievements with progress ·
          game performance · revision stats · chapters completed · mastery per topic ·
          theme (Dark / Light / System) · account (claim guest, log in, log out) · install
```

## Card Battle layout
- **Top:** close, chapter name, card n/N + round, live XP (floating +XP).
- **Middle:** large card (round badge, difficulty pips, optional scenario, prompt), four stacked answer buttons (≥ 44 px), explanation panel after answering, Next button.
- **Bottom:** Correct Stack (left), streak/offline indicator, Wrong Stack (right, tappable → bottom sheet → full post-mortem).
- Correct → card flies **left**; wrong → **right**; offline → drops **down** into a pending pile.
- Swipe the revealed card to continue; keyboard 1–4 / A–D to answer, Enter to continue. Buttons are always present: swipe is never required.

## Navigation rules
- Thumb zone: primary actions sit at the bottom (sticky CTAs, Next card).
- Secondary actions open **bottom sheets** (Wrong Stack, game info, account).
- Back arrows on secondary pages; ✕ on full-screen games.
