import type { QuestionDef, Reference } from "../types";

type Q = Omit<QuestionDef, "chapterId" | "sources" | "articleId"> & { sources?: Reference[] };

const withDefaults =
  (chapterId: string, articleId: string, sources: Reference[]) =>
  (q: Q): QuestionDef => ({ ...q, chapterId, articleId, sources: q.sources ?? sources });

// ───────────────────────── Rate Limiter ─────────────────────────
const rl = withDefaults("w2-rate-limiter", "a-rate-limiting", [
  { kind: "book", label: "SDI Vol. 1, Ch. 4" },
  { kind: "primer", label: "System Design Primer: API gateway" },
]);

export const RATE_LIMITER_QUESTIONS: QuestionDef[] = [
  rl({
    id: "q-rl-01", topicId: "t-rl-algorithms", round: "requirements", difficulty: 1,
    context: "TicketTornado's checkout API is flooded by bots during on-sales.",
    prompt: "Which requirement is MOST important to clarify for the rate limiter?",
    options: [
      { id: "a", text: "What identifies a client (user ID, IP, API key) and what the limits are per endpoint", why: "Correct: the limiter key and the thresholds define everything else." },
      { id: "b", text: "Which font the error page uses", why: "Irrelevant to limiting." },
      { id: "c", text: "Whether to store tickets in PostgreSQL", why: "Separate concern." },
      { id: "d", text: "How many engineers will maintain it", why: "Not a design requirement for the limiter." },
    ],
    correct: "a",
    explanation: "Rate limiting is \"N requests per window per key\". Choosing the key (IP vs user vs key) and per-endpoint rules is the core requirement.",
    realWorld: "Public APIs typically limit per API key, with separate stricter limits on expensive endpoints.",
  }),
  rl({
    id: "q-rl-02", topicId: "t-rl-algorithms", round: "deep-dive", difficulty: 2,
    prompt: "Which algorithm allows short bursts while enforcing a long-term average rate?",
    options: [
      { id: "a", text: "Fixed window counter", why: "Allows edge bursts by accident, not by design, and has no smooth average." },
      { id: "b", text: "Leaking bucket", why: "Smooths output to a constant rate; bursts are queued or dropped." },
      { id: "c", text: "Token bucket", why: "Correct: capacity sets burst size, refill rate sets the average." },
      { id: "d", text: "Round robin", why: "A load-balancing strategy, not a rate limiter." },
    ],
    correct: "c",
    explanation: "Tokens accumulate up to capacity while idle, so a client can burst, then is held to the refill rate.",
    realWorld: "Token buckets are widely used by API providers and network traffic shapers.",
  }),
  rl({
    id: "q-rl-03", topicId: "t-rl-algorithms", round: "bottleneck", difficulty: 2,
    context: "Limit: 100 requests per minute, fixed windows starting on the minute. A bot sends 100 requests at 12:00:59 and 100 at 12:01:00.",
    prompt: "What happens?",
    options: [
      { id: "a", text: "The second batch is rejected", why: "It falls into a new window with a fresh count." },
      { id: "b", text: "All 200 are allowed: 2× the limit within about one second", why: "Correct: the boundary problem of fixed windows." },
      { id: "c", text: "Only 50 of each batch are allowed", why: "Fixed windows don't split like this." },
      { id: "d", text: "The bot is permanently banned", why: "Basic rate limiting doesn't ban." },
    ],
    correct: "b",
    explanation: "Fixed windows reset abruptly. Sliding window log or sliding window counter smooth this boundary effect.",
    realWorld: "This is why many APIs moved from fixed windows to sliding windows or token buckets.",
  }),
  rl({
    id: "q-rl-04", topicId: "t-rl-algorithms", round: "estimation", difficulty: 2,
    context: "Sliding window log, 10M active clients, up to 100 timestamps each, 8 bytes per timestamp.",
    prompt: "Roughly how much memory do the logs need?",
    options: [
      { id: "a", text: "~8 MB", why: "Off by 1000×." },
      { id: "b", text: "~80 GB", why: "Off by 10×." },
      { id: "c", text: "~800 MB", why: "Off by 10×." },
      { id: "d", text: "~8 GB (before data-structure overhead)", why: "Correct: 10⁷ × 100 × 8 B = 8 × 10⁹ B ≈ 8 GB." },
    ],
    correct: "d",
    explanation: "10M × 100 × 8 bytes = 8 GB raw, and sorted-set overhead in Redis can multiply that several times. This is why counters are preferred at scale.",
    realWorld: "Memory cost is the main argument against sliding logs for high-volume APIs.",
  }),
  rl({
    id: "q-rl-05", topicId: "t-rl-distributed", round: "high-level", difficulty: 2,
    prompt: "Where do counters usually live when 50 API servers enforce the same limit?",
    options: [
      { id: "a", text: "In each server's local memory, unsynchronised", why: "Each server would allow the full limit: 50× too permissive." },
      { id: "b", text: "In a shared in-memory store like Redis with atomic operations", why: "Correct: one source of truth, fast, with atomic INCR/Lua." },
      { id: "c", text: "In the relational database with a row per request", why: "Too slow and write-heavy for per-request checks." },
      { id: "d", text: "In the client's cookie", why: "Clients can tamper with cookies." },
    ],
    correct: "b",
    explanation: "A centralised in-memory store gives a consistent count with sub-millisecond latency. Atomicity avoids races.",
    realWorld: "Redis with INCR + EXPIRE or a Lua token-bucket script is the classic implementation.",
  }),
  rl({
    id: "q-rl-06", topicId: "t-rl-distributed", round: "bottleneck", difficulty: 3,
    context: "Two servers simultaneously read counter=99 (limit 100), both allow, both write 100.",
    prompt: "What fixes this race?",
    options: [
      { id: "a", text: "Add more servers", why: "More servers make races more likely." },
      { id: "b", text: "Lower the limit to 98", why: "Doesn't remove the race, just shifts it." },
      { id: "c", text: "Make check-and-increment atomic (INCR then compare, or a Lua script)", why: "Correct: one atomic step means no interleaving." },
      { id: "d", text: "Log every request", why: "Logging doesn't change the decision." },
    ],
    correct: "c",
    explanation: "Read-then-write is not atomic. Using INCR (returns the new value) and comparing it, or running the whole algorithm in a Lua script, makes it atomic in Redis.",
    realWorld: "Lua scripts in Redis run atomically, which is why token-bucket implementations use them.",
  }),
  rl({
    id: "q-rl-07", topicId: "t-rl-distributed", round: "api-data", difficulty: 1,
    prompt: "What should the API return when a client exceeds the limit?",
    options: [
      { id: "a", text: "HTTP 429 with Retry-After and rate-limit headers", why: "Correct: standard status plus guidance for backing off." },
      { id: "b", text: "HTTP 500 Internal Server Error", why: "Misleading: nothing is broken on the server." },
      { id: "c", text: "HTTP 200 with an empty body", why: "Clients will think it succeeded." },
      { id: "d", text: "Close the TCP connection silently", why: "Clients will retry aggressively and can't tell why." },
    ],
    correct: "a",
    explanation: "429 Too Many Requests is defined for exactly this. Headers like X-Ratelimit-Remaining and Retry-After help clients behave.",
    realWorld: "Most major public APIs return 429 and document their rate-limit headers.",
  }),
  rl({
    id: "q-rl-08", topicId: "t-rl-distributed", round: "boss", difficulty: 3,
    context: "Redis (holding the counters) becomes unreachable during a ticket on-sale.",
    prompt: "What is the most defensible policy?",
    options: [
      { id: "a", text: "Fail closed on every endpoint: reject all traffic", why: "Turns a limiter outage into a full outage." },
      { id: "b", text: "Fail open on every endpoint: no limits", why: "Bots would hit checkout unthrottled exactly when it matters." },
      { id: "c", text: "Decide per endpoint: fail closed (or use a conservative local fallback) for checkout and login, fail open for browsing", why: "Correct: match the failure policy to the risk of each endpoint." },
      { id: "d", text: "Restart all API servers", why: "Doesn't restore Redis and causes more disruption." },
    ],
    correct: "c",
    explanation: "Fail-open vs fail-closed is a trade-off between availability and protection. A per-endpoint policy, possibly with approximate local limits as fallback, balances both.",
    realWorld: "Resilient systems often keep a local in-process limiter as a degraded fallback when the shared store is down.",
  }),
];

// ───────────────────────── Consistent Hashing ─────────────────────────
const ch = withDefaults("w2-consistent-hashing", "a-consistent-hashing", [
  { kind: "book", label: "SDI Vol. 1, Ch. 5" },
  { kind: "primer", label: "System Design Primer: Sharding" },
]);

export const CONSISTENT_HASHING_QUESTIONS: QuestionDef[] = [
  ch({
    id: "q-ch-01", topicId: "t-ch-rehashing", round: "requirements", difficulty: 1,
    context: "A cache cluster uses server = hash(key) % 8. Ops adds a 9th server and the database is overwhelmed.",
    prompt: "Why did the database get overwhelmed?",
    options: [
      { id: "a", text: "The new server was faulty", why: "The failure mode is structural, not hardware." },
      { id: "b", text: "Changing the divisor remapped most keys, so most cache lookups missed", why: "Correct: ~8/9 of keys changed servers, all those reads went to the DB." },
      { id: "c", text: "Redis doesn't support 9 nodes", why: "It does." },
      { id: "d", text: "The hash function became slower", why: "Hash cost doesn't change with node count." },
    ],
    correct: "b",
    explanation: "With modulo hashing, going from n to n+1 servers remaps about n/(n+1) of keys. A cache becomes nearly cold instantly.",
    realWorld: "Early memcached deployments hit exactly this; client libraries adopted consistent hashing (e.g. ketama) in response.",
  }),
  ch({
    id: "q-ch-02", topicId: "t-ch-ring", round: "high-level", difficulty: 1,
    prompt: "On a consistent hash ring, how is a key's server found?",
    options: [
      { id: "a", text: "Pick a random server", why: "Lookups must be deterministic." },
      { id: "b", text: "hash(key) modulo the number of servers", why: "That's the scheme we're replacing." },
      { id: "c", text: "Ask every server whether it has the key", why: "Broadcast lookups don't scale." },
      { id: "d", text: "Hash the key onto the ring, then move clockwise to the first server", why: "Correct: the first server clockwise owns the key." },
    ],
    correct: "d",
    explanation: "Servers and keys share one hash space. Ownership = first server clockwise, found with a binary search over sorted server positions.",
    realWorld: "Dynamo-style stores and many cache clients implement exactly this lookup.",
  }),
  ch({
    id: "q-ch-03", topicId: "t-ch-ring", round: "estimation", difficulty: 2,
    context: "A ring has 4 servers holding 10 million keys, evenly balanced. You add a 5th server.",
    prompt: "Roughly how many keys move?",
    options: [
      { id: "a", text: "~2 million", why: "Correct: the new server takes about 1/5 of the keys." },
      { id: "b", text: "~8 million", why: "That's close to modulo behaviour." },
      { id: "c", text: "0", why: "The new server must own some keys." },
      { id: "d", text: "~10 million", why: "That's a full reshuffle." },
    ],
    correct: "a",
    explanation: "On average k/n keys move: 10M / 5 = 2M. All other keys stay where they were.",
    realWorld: "This bounded movement is what makes online scaling of caches and storage clusters practical.",
  }),
  ch({
    id: "q-ch-04", topicId: "t-ch-ring", round: "deep-dive", difficulty: 2,
    prompt: "What problem do virtual nodes solve?",
    options: [
      { id: "a", text: "They encrypt keys on the ring", why: "Virtual nodes have nothing to do with encryption." },
      { id: "b", text: "They remove the need for replication", why: "Replication is still needed for durability." },
      { id: "c", text: "They even out partition sizes and spread a failed server's load across many servers", why: "Correct: many small partitions per server give better balance." },
      { id: "d", text: "They make lookups O(1)", why: "Lookup is still a binary search over positions." },
    ],
    correct: "c",
    explanation: "With few points on the ring, arcs vary wildly in size. Placing each server at many positions averages this out.",
    realWorld: "Wide-column stores use many tokens per node for the same reason.",
  }),
  ch({
    id: "q-ch-05", topicId: "t-ch-ring", round: "api-data", difficulty: 2,
    prompt: "You want 3 replicas per key on a ring with virtual nodes. How do you choose them?",
    options: [
      { id: "a", text: "Take the next 3 virtual nodes clockwise, even if two belong to the same server", why: "Two replicas on one physical server defeats replication." },
      { id: "b", text: "Walk clockwise and pick the first 3 distinct physical servers", why: "Correct: replicas must land on different machines (ideally different racks/zones)." },
      { id: "c", text: "Pick 3 random servers", why: "Non-deterministic lookups break reads." },
      { id: "d", text: "Store all 3 copies on the owner", why: "One machine failure loses all copies." },
    ],
    correct: "b",
    explanation: "Skip virtual nodes that map to a physical server already chosen. Production systems also spread replicas across availability zones.",
    realWorld: "Dynamo calls this list the preference list.",
  }),
  ch({
    id: "q-ch-06", topicId: "t-ch-ring", round: "bottleneck", difficulty: 3,
    context: "One celebrity's profile key receives 30% of all reads and its node is at 100% CPU.",
    prompt: "Does adding virtual nodes fix this?",
    options: [
      { id: "a", text: "Yes, virtual nodes split individual keys", why: "A single key always maps to a single position." },
      { id: "b", text: "Yes, if you add 10,000 virtual nodes", why: "More vnodes still put the key on one owner." },
      { id: "c", text: "No, the fix is to switch back to modulo hashing", why: "Modulo has the same single-owner property." },
      { id: "d", text: "No: a hot key needs key-level fixes such as replicating it to many nodes or local caching", why: "Correct: consistent hashing balances ranges, not individual keys." },
    ],
    correct: "d",
    explanation: "Hot-key mitigation: replicate the hot key under multiple suffixes (key#1..key#N) and read from a random one, add an in-process cache, or coalesce requests.",
    realWorld: "Social platforms special-case celebrity accounts in caches and feeds.",
  }),
  ch({
    id: "q-ch-07", topicId: "t-ch-rehashing", round: "deep-dive", difficulty: 2,
    prompt: "A server is removed from the ring. Where do its keys go?",
    options: [
      { id: "a", text: "To the next server clockwise (for each of its arcs)", why: "Correct: only the departed server's keys move, to their successors." },
      { id: "b", text: "Every key in the cluster is rehashed", why: "That's modulo behaviour." },
      { id: "c", text: "They're deleted", why: "Data moves to successors; with replication it's already there." },
      { id: "d", text: "To the previous server counter-clockwise", why: "Ownership goes clockwise in this convention." },
    ],
    correct: "a",
    explanation: "With virtual nodes, the departed server had many small arcs, so its load spreads over many successors.",
    realWorld: "With replication factor 3, successors usually already hold a replica, so recovery is mostly re-replication.",
  }),
  ch({
    id: "q-ch-08", topicId: "t-ch-ring", round: "boss", difficulty: 3,
    context: "Design a sharded cache for 200 GB of hot data on 64 GB nodes, which must scale without a cold-cache incident.",
    prompt: "Which design is best?",
    options: [
      { id: "a", text: "4 nodes, modulo hashing, flush everything when scaling", why: "Guarantees a cold-cache stampede." },
      { id: "b", text: "Consistent hashing with ~100–200 virtual nodes per server, 5+ nodes for headroom, gradual node addition and monitored hit rate", why: "Correct: bounded key movement, balanced load, capacity headroom." },
      { id: "c", text: "One 256 GB node", why: "Single point of failure; a restart empties the whole cache." },
      { id: "d", text: "Random placement with broadcast lookups", why: "Every read hits every node." },
    ],
    correct: "b",
    explanation: "200 GB / 64 GB needs at least 4 nodes; 5+ leaves headroom for failure. Consistent hashing with virtual nodes keeps rebalancing small and even.",
    realWorld: "Large cache fleets add nodes one at a time and watch hit-rate dashboards during rebalancing.",
  }),
];
