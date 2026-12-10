import type { Article } from "../types";

export const rateLimiting: Article = {
  id: "a-rate-limiting",
  topicId: "t-rl-algorithms",
  chapterId: "w2-rate-limiter",
  title: "Rate Limiting: Algorithms, Placement and Distributed Counters",
  dek: "A rate limiter decides, in microseconds, whether a request deserves your servers. Get it wrong and you either drop real users or let abuse through.",
  readMinutes: 15,
  tags: ["rate limiter", "token bucket", "sliding window", "redis", "api gateway", "429"],
  sections: [
    {
      key: "what",
      blocks: [
        { type: "p", text: "A **rate limiter** caps how many requests a client (user, API key, IP, tenant) may send in a time window. Requests over the limit are rejected, typically with **HTTP 429 Too Many Requests**, or queued or degraded." },
      ],
    },
    {
      key: "why",
      blocks: [
        { type: "list", items: [
          "**Prevent resource starvation** from abuse or buggy clients (accidental retry storms are as dangerous as attacks).",
          "**Control cost** when each request calls a paid third-party API.",
          "**Fairness** between tenants of a shared service.",
          "**Protect downstream** services and databases from overload.",
        ] },
      ],
    },
    {
      key: "problem",
      blocks: [{ type: "p", text: "Without limits, one client's 40,000 requests per second competes on equal terms with a real user's single click. The limiter turns \"first come, first served until we fall over\" into \"everyone gets a fair, bounded share\"." }],
    },
    {
      key: "internals",
      blocks: [
        { type: "p", text: "**Token bucket.** A bucket holds up to *capacity* tokens and is refilled at *rate* tokens per second. Each request takes one token; no token, request rejected. Allows short bursts up to capacity while enforcing the long-run average. Two parameters, tiny memory per key." },
        { type: "code", lang: "ts", caption: "Token bucket (lazy refill)", code: "function allow(b: Bucket, now: number): boolean {\n  const elapsed = (now - b.last) / 1000;\n  b.tokens = Math.min(b.capacity, b.tokens + elapsed * b.rate);\n  b.last = now;\n  if (b.tokens < 1) return false;\n  b.tokens -= 1;\n  return true;\n}" },
        { type: "p", text: "**Leaking bucket.** Requests enter a FIFO queue processed at a fixed rate; if the queue is full, new requests are dropped. Produces a smooth outflow, good for protecting a fixed-capacity backend, but bursts of fresh traffic can be starved behind old requests." },
        { type: "p", text: "**Fixed window counter.** Count requests per key in fixed windows (e.g. per minute). Simple, but a burst at the end of one window and the start of the next can let through **up to 2×** the limit in a short span." },
        { type: "p", text: "**Sliding window log.** Store a timestamp per request; drop timestamps older than the window; allow if the count is below the limit. Precise, but memory grows with request volume, since even rejected requests may be logged." },
        { type: "p", text: "**Sliding window counter.** Blend the current and previous fixed windows: `count = current + previous × overlap%`. Smooths the boundary spike with constant memory; it's an approximation that assumes the previous window's requests were evenly spread." },
      ],
    },
    {
      key: "architecture",
      blocks: [
        { type: "flow", title: "Where the limiter sits", steps: ["Client", "API gateway / middleware: rate limiter", "Redis (counters)", "API servers"] },
        { type: "p", text: "Rules (e.g. *5 login attempts per minute per IP*, *1,000 API calls per hour per key*) are stored as config and cached in the limiter. Counters live in a fast shared store such as Redis using atomic operations (`INCR` with `EXPIRE`, or a Lua script for token bucket)." },
        { type: "p", text: "Responses should include headers such as `X-Ratelimit-Remaining`, `X-Ratelimit-Limit` and `Retry-After` so well-behaved clients can back off." },
      ],
    },
    {
      key: "approaches",
      blocks: [
        { type: "table", headers: ["Placement", "Pros", "Cons"], rows: [
          ["Client side", "Saves requests", "Untrustworthy; clients can be modified"],
          ["Middleware / API gateway", "Central, language-agnostic, often managed", "Another hop; gateway config may be limited"],
          ["Inside the service", "Full control, rich context (user tier)", "Must be implemented per service"],
        ] },
        { type: "table", headers: ["Algorithm", "Bursts", "Memory", "Accuracy"], rows: [
          ["Token bucket", "Allowed up to capacity", "O(1)", "Good"],
          ["Leaking bucket", "Smoothed (queued)", "O(queue)", "Good"],
          ["Fixed window", "2× at edges", "O(1)", "Weak at boundaries"],
          ["Sliding log", "Precise", "O(requests)", "Exact"],
          ["Sliding window counter", "Smoothed", "O(1)", "Approximate"],
        ] },
      ],
    },
    {
      key: "advantages",
      blocks: [{ type: "list", items: ["Protects availability for real users.", "Bounds cost of downstream calls.", "Creates fair-use tiers (free vs paid)."] }],
    },
    {
      key: "disadvantages",
      blocks: [{ type: "list", items: ["Adds latency and a dependency (the counter store).", "Wrong thresholds hurt real users.", "Shared IPs (offices, carrier NAT) can be over-limited when keyed by IP."] }],
    },
    {
      key: "tradeoffs",
      blocks: [
        { type: "p", text: "**Accuracy vs memory** (log vs counter). **Burst tolerance vs smoothness** (token vs leaking bucket). **Fail open vs fail closed** when the counter store is down: failing open keeps the product up but drops protection; failing closed protects the backend but causes an outage." },
      ],
    },
    {
      key: "failures",
      blocks: [
        { type: "list", items: [
          "**Race condition:** two servers read counter=4, both allow, both write 5. Fix with atomic `INCR` or a Lua script executed atomically in Redis.",
          "**Synchronisation:** multiple limiter nodes with local counters each allow the full limit. Use a centralised store, or accept approximate limits with periodic sync.",
          "**Redis outage:** decide fail-open vs fail-closed per endpoint (login: closed, browsing: open).",
          "**Hot keys:** one massive tenant hammers one Redis shard; shard counters by key or use local pre-aggregation.",
        ] },
      ],
    },
    {
      key: "use-cases",
      blocks: [{ type: "list", items: ["Public APIs with per-key quotas.", "Login and OTP endpoints (brute-force protection).", "Ticketing and flash sales.", "Outbound calls to paid third-party APIs."] }],
    },
    {
      key: "interview",
      blocks: [
        { type: "qa", q: "Which algorithm allows bursts but enforces an average?", a: "Token bucket: capacity controls burst size, refill rate controls the average." },
        { type: "qa", q: "How do you make a limiter correct across 50 API servers?", a: "Keep counters in a shared store with atomic operations (Redis INCR/Lua), keyed by client and window." },
        { type: "qa", q: "What should a rejected client see?", a: "HTTP 429 with Retry-After and rate-limit headers." },
      ],
    },
    {
      key: "mistakes",
      blocks: [{ type: "list", items: ["Read-then-write counters without atomicity.", "Keying only by IP for authenticated APIs.", "No headers, so clients retry immediately and make it worse.", "Same limit for every endpoint regardless of cost."] }],
    },
    {
      key: "related",
      blocks: [{ type: "list", items: ["API gateway", "Caching with Redis", "Backpressure & load shedding", "Idempotency keys"] }],
    },
    {
      key: "further",
      blocks: [{ type: "p", text: "The book chapter compares the five algorithms with diagrams. Many public API providers document their rate-limit headers and algorithms; reading two or three of those is an excellent sanity check." }],
    },
  ],
  references: [
    { kind: "book", label: "System Design Interview Vol. 1 (Alex Xu), Ch. 4: Design A Rate Limiter" },
    { kind: "primer", label: "System Design Primer: API gateway & cache sections", url: "https://github.com/donnemartin/system-design-primer" },
    { kind: "original", label: "SYSTEM QUEST code samples" },
  ],
  relatedArticleIds: ["a-consistent-hashing", "a-scaling-journey"],
};
