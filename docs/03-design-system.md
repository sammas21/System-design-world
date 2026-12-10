# 3. Design System

Premium dark mode by default with a full **light theme**; users choose Dark / Light / System in Profile (stored in `localStorage`, applied before first paint to avoid flashes).

## Tokens (`src/app/globals.css`)
| Token | Dark | Light | Use |
|---|---|---|---|
| `--bg` | `#070a19` deep navy | `#f3f5ff` | page background + two radial glows (blue, purple) |
| `--surface` / `-2` / `-3` | `#0f1532` / `#151d42` / `#1c2653` | `#fff` / `#eef1ff` / `#e2e7ff` | cards, inputs, tracks |
| `--primary` → `--primary-2` | `#6b85ff` → `#a855f7` | `#4559f0` → `#7c3aed` | electric blue → purple gradient: CTAs, progress |
| `--accent` | `#22d3ee` | `#0891b2` | info highlights |
| `--success` / `--danger` | green / rose | darker variants | Correct / Wrong stacks |
| `--gold` | `#fbbf24` | `#d97706` | stars, coins, achievements |
| `--text` / `-muted` / `-faint` | `#eef1ff` / `#a3abd0` / `#6e77a3` | `#11163a` / `#4f5880` / `#7d85a8` | 3-step text hierarchy, ≥ 4.5:1 for body text |

Tailwind 4 maps these to utilities (`bg-surface`, `text-muted`, `border-line`, `gradient-primary`…), so every component themes automatically.

## Type
System UI stack (SF Pro / Segoe / Roboto). Headings 800–900 weight, tight tracking; body 16 px / 1.7 line-height in articles; small caps-style labels at 11 px bold uppercase with wide tracking.

## Shape & depth
Rounded 16–24 px cards, 1 px hairline borders, soft shadows, a glow on primary elements. World banners use per-world gradient accents (blue, violet, cyan, emerald, amber, rose) with a twinkling starfield.

## Components (`src/components/ui`)
`Button`, `ButtonLink`, `ProgressBar`, `Ring`, `Pill`, `Stars`, `Sheet` (bottom sheet, drag to dismiss, Esc), `PageHeader` (sticky, safe-area aware), `Skeleton`, `Rich` (inline **bold**/`code`), `Icon` (inline SVG set). Game parts: `OptionButton`, `CardBattle`, `Results`.

## Motion
Framer Motion springs for cards, stacks, stars and sheets; shake on wrong, pop on correct; haptics via `navigator.vibrate` where available. `MotionConfig reducedMotion="user"` plus a CSS `prefers-reduced-motion` override disable non-essential animation.

## Mobile & accessibility rules
- Minimum 44 × 44 px touch targets (`.tap`).
- `viewport-fit=cover` with `env(safe-area-inset-*)` padding for notches and the home indicator.
- No horizontal scroll on normal pages; tables become stacked cards below 640 px.
- 16 px inputs (no iOS zoom), `enterKeyHint`, `autocomplete` on forms.
- Visible focus rings, `aria-live` for card results, `role=progressbar`, labelled icon buttons, radio-group theme picker.
