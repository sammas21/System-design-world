# SYSTEM QUEST

**Think. Design. Scale. Conquer.** A mobile-first, installable PWA that teaches system design through card battles, a world map, deep articles and spaced revision.

- Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Framer Motion · Zustand · TanStack Query · Zod
- PWA: web manifest, custom service worker, IndexedDB (Dexie), background sync, update prompt
- Server: Next.js route handlers · Prisma 7 (MariaDB driver adapter) · MySQL/MariaDB
- Dark and light themes

## Design docs
1. [Product architecture](docs/01-product-architecture.md)
2. [Mobile information architecture](docs/02-mobile-information-architecture.md)
3. [Design system](docs/03-design-system.md)
4. [Database schema](docs/04-database-schema.md)
5. [PWA technical architecture](docs/05-pwa-architecture.md)
6. [Implementation roadmap](docs/06-implementation-roadmap.md)

## Run locally
```bash
npm install
cp .env.example .env.local   # point DB_* at a MySQL/MariaDB database you own
npm run build && npm start   # migrations + content sync run automatically on first request
npm test                     # engine unit tests
```
`npm run dev` works too (the service worker only registers in production builds).

## Deploy (Hostinger)
Hostinger builds the `main` branch with `npm run build` and serves it with Node.js. Database credentials come from environment variables set in hPanel (`DB_HOST=127.0.0.1`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`). Nothing secret is committed.

## Content & attribution
Curriculum chapters are mapped to *System Design Interview* Vol. 1 & 2 (Alex Xu; Vol. 2 with Sahn Lam) and the [System Design Primer](https://github.com/donnemartin/system-design-primer). All articles, questions and explanations here are original writing; no book text, figures or question sets are reproduced.
