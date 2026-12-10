import type { Chapter, World } from "./types";

// Curriculum map. Book references point to chapter numbers in
// "System Design Interview – An Insider's Guide" Vol. 1 and Vol. 2 by Alex Xu
// (and Sahn Lam for Vol. 2). Primer topics refer to github.com/donnemartin/system-design-primer.
// All explanations, articles and questions in this app are original writing.

export const WORLDS: World[] = [
  {
    id: "w1",
    sequence: 1,
    title: "Foundations",
    subtitle: "Think like an architect",
    description:
      "How a single server grows into a global system, how to size a system with napkin math, and how to run a design interview from the first question to the wrap-up.",
    accent: "blue",
    chapterIds: ["w1-scale", "w1-estimation", "w1-framework"],
  },
  {
    id: "w2",
    sequence: 2,
    title: "Infrastructure",
    subtitle: "The building blocks",
    description:
      "Rate limiters, consistent hashing, key-value stores, ID generators, caches, CDNs and load balancers: the components every large system is assembled from.",
    accent: "violet",
    chapterIds: ["w2-rate-limiter", "w2-consistent-hashing", "w2-kv-store", "w2-unique-id", "w2-caching-cdn"],
  },
  {
    id: "w3",
    sequence: 3,
    title: "Distributed Systems",
    subtitle: "When one machine is not enough",
    description:
      "Consistency models, CAP and PACELC, replication, message queues, and the pipelines that collect metrics and aggregate events at scale.",
    accent: "cyan",
    chapterIds: ["w3-cap", "w3-message-queue", "w3-metrics", "w3-ad-click"],
  },
  {
    id: "w4",
    sequence: 4,
    title: "Real-World Systems",
    subtitle: "Design the apps you use daily",
    description:
      "End-to-end case studies: URL shortener, crawler, notifications, news feed, chat, autocomplete, video streaming, file sync and location services.",
    accent: "emerald",
    chapterIds: [
      "w4-url-shortener",
      "w4-web-crawler",
      "w4-notifications",
      "w4-news-feed",
      "w4-chat",
      "w4-autocomplete",
      "w4-video",
      "w4-file-sync",
      "w4-proximity",
      "w4-nearby-friends",
      "w4-maps",
    ],
  },
  {
    id: "w5",
    sequence: 5,
    title: "Scalability & Reliability",
    subtitle: "Correct under pressure",
    description:
      "Systems where correctness and durability matter as much as throughput: reservations, email at scale, object storage and real-time leaderboards.",
    accent: "amber",
    chapterIds: ["w5-hotel", "w5-email", "w5-object-storage", "w5-leaderboard"],
  },
  {
    id: "w6",
    sequence: 6,
    title: "Architect's Arena",
    subtitle: "Money, markets and the final boss",
    description:
      "Payments, wallets and exchanges, where every message must be processed exactly once, followed by full interview survival runs.",
    accent: "rose",
    chapterIds: ["w6-payments", "w6-wallet", "w6-exchange", "w6-interview-survival"],
  },
];

const soon = (
  id: string,
  worldId: string,
  sequence: number,
  title: string,
  summary: string,
  difficulty: Chapter["difficulty"],
  prerequisites: string[],
  book?: Chapter["book"],
  primerTopics?: string[],
): Chapter => ({
  id,
  worldId,
  sequence,
  title,
  summary,
  difficulty,
  prerequisites,
  book,
  primerTopics,
  playable: false,
  topics: [],
});

export const CHAPTERS: Chapter[] = [
  // ───────────── World 1 ─────────────
  {
    id: "w1-scale",
    worldId: "w1",
    sequence: 1,
    title: "Scale From Zero to Millions",
    summary:
      "Grow a single-server app step by step: split the database, add load balancers, replicas, caches, a CDN, stateless web tiers, multiple data centres, queues and sharding.",
    difficulty: 1,
    prerequisites: [],
    book: { volume: 1, chapter: 1, title: "Scale From Zero To Millions Of Users" },
    primerTopics: ["Load balancer", "Database replication", "Cache", "CDN", "Asynchronism"],
    playable: true,
    scenario:
      "PawPal, a pet-adoption marketplace, just got featured on national TV. Yesterday it served 2,000 users from one VM running the web server and MySQL together. Tomorrow marketing expects 2 million visitors. You are the first architect they've hired.",
    topics: [
      { id: "t-scale-tiers", title: "Separating tiers & load balancing", description: "Why web and data tiers split first, and how a load balancer removes the single web server as a failure point.", articleId: "a-scaling-journey" },
      { id: "t-scale-replication", title: "Database replication", description: "Primary/replica topologies, read scaling and failover.", articleId: "a-scaling-journey" },
      { id: "t-scale-cache-cdn", title: "Caching & CDNs", description: "Cache-aside, expiry, eviction and pushing static assets to the edge.", articleId: "a-scaling-journey" },
      { id: "t-scale-stateless", title: "Stateless tiers, queues & sharding", description: "Moving session state out, decoupling with queues and splitting data across shards.", articleId: "a-scaling-journey" },
    ],
  },
  {
    id: "w1-estimation",
    worldId: "w1",
    sequence: 2,
    title: "Back-of-the-Envelope Estimation",
    summary:
      "Turn vague traffic numbers into QPS, peak load, storage and bandwidth using powers of two and latency numbers every engineer should know.",
    difficulty: 2,
    prerequisites: ["w1-scale"],
    book: { volume: 1, chapter: 2, title: "Back-of-the-envelope Estimation" },
    primerTopics: ["Powers of two table", "Latency numbers every programmer should know"],
    playable: true,
    scenario:
      "Snapnote, a photo-journaling app, has 50 million monthly users. The CFO wants to know how many servers and how much storage the next year will cost, and you have 10 minutes and a whiteboard.",
    topics: [
      { id: "t-est-traffic", title: "Traffic: DAU, QPS and peaks", description: "From users to requests per second, including peak factors and read/write ratios.", articleId: "a-napkin-math" },
      { id: "t-est-storage", title: "Storage & bandwidth", description: "Bytes per object, retention, replication factor and egress.", articleId: "a-napkin-math" },
      { id: "t-est-latency", title: "Latency numbers & powers of two", description: "Orders of magnitude for memory, disk, network and data-size units.", articleId: "a-napkin-math" },
    ],
  },
  {
    id: "w1-framework",
    worldId: "w1",
    sequence: 3,
    title: "The Design Interview Framework",
    summary:
      "A repeatable four-step method: clarify scope, propose a high-level design, deep dive where it matters, and wrap up with bottlenecks and next steps.",
    difficulty: 2,
    prerequisites: ["w1-estimation"],
    book: { volume: 1, chapter: 3, title: "A Framework For System Design Interviews" },
    primerTopics: ["How to approach a system design interview question"],
    playable: true,
    scenario:
      "Your interviewer says only: \"Design a ride-hailing app.\" The clock shows 45 minutes. What you do in the first five decides whether the next forty go well.",
    topics: [
      { id: "t-fw-scope", title: "Clarifying requirements & scope", description: "Functional vs non-functional requirements, constraints and priorities.", articleId: "a-interview-framework" },
      { id: "t-fw-design", title: "High-level design & deep dives", description: "Getting buy-in on a blueprint, then going deep on the riskiest component.", articleId: "a-interview-framework" },
      { id: "t-fw-wrapup", title: "Wrap-up & communication", description: "Bottlenecks, failure modes, operations and what you'd do next.", articleId: "a-interview-framework" },
    ],
  },

  // ───────────── World 2 ─────────────
  {
    id: "w2-rate-limiter",
    worldId: "w2",
    sequence: 1,
    title: "Design a Rate Limiter",
    summary:
      "Protect APIs from abuse and overload with token buckets, leaky buckets and sliding windows, enforced consistently across a fleet of servers.",
    difficulty: 3,
    prerequisites: ["w1-framework"],
    book: { volume: 1, chapter: 4, title: "Design A Rate Limiter" },
    primerTopics: ["API gateway", "Cache"],
    playable: true,
    scenario:
      "TicketTornado sells concert tickets. When a big tour goes on sale, bots fire 40,000 requests per second at the checkout API and real fans get timeouts. Design the rate limiter that keeps checkout alive.",
    topics: [
      { id: "t-rl-algorithms", title: "Rate-limiting algorithms", description: "Token bucket, leaking bucket, fixed window, sliding log and sliding window counter.", articleId: "a-rate-limiting" },
      { id: "t-rl-distributed", title: "Distributed rate limiting", description: "Shared counters in Redis, race conditions, synchronisation and where the limiter lives.", articleId: "a-rate-limiting" },
    ],
  },
  {
    id: "w2-consistent-hashing",
    worldId: "w2",
    sequence: 2,
    title: "Consistent Hashing",
    summary:
      "Distribute keys across servers so that adding or removing a node moves only a small fraction of the data, using a hash ring and virtual nodes.",
    difficulty: 3,
    prerequisites: ["w2-rate-limiter"],
    book: { volume: 1, chapter: 5, title: "Design Consistent Hashing" },
    primerTopics: ["Sharding", "Partitioning"],
    playable: true,
    scenario:
      "Your cache cluster for a social app has 8 nodes using `hash(key) % 8`. Ops adds a 9th node during a traffic spike and the database falls over within a minute. Explain why, and design a better scheme.",
    topics: [
      { id: "t-ch-rehashing", title: "The rehashing problem", description: "Why modulo hashing reshuffles almost every key when the cluster size changes.", articleId: "a-consistent-hashing" },
      { id: "t-ch-ring", title: "Hash ring & virtual nodes", description: "Placing servers and keys on a ring, finding owners clockwise, and balancing load with virtual nodes.", articleId: "a-consistent-hashing" },
    ],
  },
  soon("w2-kv-store", "w2", 3, "Design a Key-Value Store", "Partitioning, replication, quorum consensus, vector clocks, gossip-based failure detection and anti-entropy with Merkle trees.", 4, ["w2-consistent-hashing"], { volume: 1, chapter: 6, title: "Design A Key-value Store" }, ["NoSQL", "Consistency patterns"]),
  soon("w2-unique-id", "w2", 4, "Unique ID Generation", "Multi-master increments, UUIDs, ticket servers and Snowflake-style time-ordered IDs.", 3, ["w2-kv-store"], { volume: 1, chapter: 7, title: "Design A Unique ID Generator In Distributed Systems" }),
  soon("w2-caching-cdn", "w2", 5, "Caches, CDNs & Load Balancers", "Cache placement and invalidation, push vs pull CDNs, L4 vs L7 load balancing and reverse proxies.", 3, ["w2-unique-id"], undefined, ["Cache", "Content delivery network", "Load balancer", "Reverse proxy"]),

  // ───────────── World 3 ─────────────
  soon("w3-cap", "w3", 1, "CAP, PACELC & Consistency", "What partitions force you to give up, weak vs eventual vs strong consistency, and availability patterns.", 3, ["w2-caching-cdn"], undefined, ["CAP theorem", "Consistency patterns", "Availability patterns"]),
  soon("w3-message-queue", "w3", 2, "Distributed Message Queue", "Topics, partitions, consumer groups, delivery semantics, replication and in-sync replicas.", 4, ["w3-cap"], { volume: 2, chapter: 4, title: "Distributed Message Queue" }, ["Asynchronism"]),
  soon("w3-metrics", "w3", 3, "Metrics Monitoring & Alerting", "Time-series storage, pull vs push collection, downsampling and alert pipelines.", 4, ["w3-message-queue"], { volume: 2, chapter: 5, title: "Metrics Monitoring and Alerting System" }),
  soon("w3-ad-click", "w3", 4, "Ad Click Event Aggregation", "Streaming aggregation, windows, watermarks, exactly-once and reconciliation.", 5, ["w3-metrics"], { volume: 2, chapter: 6, title: "Ad Click Event Aggregation" }),

  // ───────────── World 4 ─────────────
  soon("w4-url-shortener", "w4", 1, "Design a URL Shortener", "Base-62 encoding vs hash + collision resolution, 301 vs 302 redirects and read-heavy caching.", 2, ["w3-ad-click"], { volume: 1, chapter: 8, title: "Design A URL Shortener" }),
  soon("w4-web-crawler", "w4", 2, "Design a Web Crawler", "URL frontier, politeness, priority, deduplication and robots.txt.", 4, ["w4-url-shortener"], { volume: 1, chapter: 9, title: "Design A Web Crawler" }),
  soon("w4-notifications", "w4", 3, "Design a Notification System", "Push, SMS and email providers, retries, templates, rate limits and delivery tracking.", 3, ["w4-web-crawler"], { volume: 1, chapter: 10, title: "Design A Notification System" }),
  soon("w4-news-feed", "w4", 4, "Design a News Feed", "Fan-out on write vs read, celebrity problem, feed caching.", 4, ["w4-notifications"], { volume: 1, chapter: 11, title: "Design A News Feed System" }),
  soon("w4-chat", "w4", 5, "Design a Chat System", "WebSockets, presence, message sync across devices and ordering.", 4, ["w4-news-feed"], { volume: 1, chapter: 12, title: "Design A Chat System" }),
  soon("w4-autocomplete", "w4", 6, "Search Autocomplete", "Tries with cached top-k, data gathering pipeline and sharding by prefix.", 4, ["w4-chat"], { volume: 1, chapter: 13, title: "Design A Search Autocomplete System" }),
  soon("w4-video", "w4", 7, "Video Streaming Platform", "Upload, transcoding DAGs, adaptive bitrate streaming and CDN cost control.", 5, ["w4-autocomplete"], { volume: 1, chapter: 14, title: "Design YouTube" }),
  soon("w4-file-sync", "w4", 8, "Cloud File Sync", "Block-level sync, deduplication, conflict resolution and notification via long polling.", 5, ["w4-video"], { volume: 1, chapter: 15, title: "Design Google Drive" }),
  soon("w4-proximity", "w4", 9, "Proximity Service", "Geohash, quadtrees and Google S2 for finding nearby businesses.", 4, ["w4-file-sync"], { volume: 2, chapter: 1, title: "Proximity Service" }),
  soon("w4-nearby-friends", "w4", 10, "Nearby Friends", "Location updates over WebSockets, pub/sub channels per user and scaling Redis pub/sub.", 4, ["w4-proximity"], { volume: 2, chapter: 2, title: "Nearby Friends" }),
  soon("w4-maps", "w4", 11, "Maps & Navigation", "Map tiles, routing graphs, ETA services and traffic updates.", 5, ["w4-nearby-friends"], { volume: 2, chapter: 3, title: "Google Maps" }),

  // ───────────── World 5 ─────────────
  soon("w5-hotel", "w5", 1, "Hotel Reservation System", "Inventory, double-booking prevention, idempotency keys and concurrency control.", 4, ["w4-maps"], { volume: 2, chapter: 7, title: "Hotel Reservation System" }),
  soon("w5-email", "w5", 2, "Distributed Email Service", "SMTP/IMAP, metadata storage, search and spam filtering at scale.", 4, ["w5-hotel"], { volume: 2, chapter: 8, title: "Distributed Email Service" }),
  soon("w5-object-storage", "w5", 3, "S3-like Object Storage", "Data vs metadata stores, erasure coding, durability and multipart upload.", 5, ["w5-email"], { volume: 2, chapter: 9, title: "S3-like Object Storage" }),
  soon("w5-leaderboard", "w5", 4, "Real-time Gaming Leaderboard", "Redis sorted sets, sharding scores and tie-breaking.", 3, ["w5-object-storage"], { volume: 2, chapter: 10, title: "Real-time Gaming Leaderboard" }),

  // ───────────── World 6 ─────────────
  soon("w6-payments", "w6", 1, "Payment System", "Pay-in/pay-out flows, PSPs, ledgers, reconciliation and exactly-once processing.", 5, ["w5-leaderboard"], { volume: 2, chapter: 11, title: "Payment System" }),
  soon("w6-wallet", "w6", 2, "Digital Wallet", "Distributed transactions, saga vs 2PC, event sourcing and reproducibility.", 5, ["w6-payments"], { volume: 2, chapter: 12, title: "Digital Wallet" }),
  soon("w6-exchange", "w6", 3, "Stock Exchange", "Order matching engine, sequencers, low-latency design and market data.", 5, ["w6-wallet"], { volume: 2, chapter: 13, title: "Stock Exchange" }),
  soon("w6-interview-survival", "w6", 4, "Interview Survival", "Mixed end-to-end interview runs across every world, scored on requirements, estimation, design and trade-offs.", 5, ["w6-exchange"]),
];
