import type { QuestionDef, Reference } from "../types";

type Q = Omit<QuestionDef, "chapterId" | "sources" | "articleId"> & { sources?: Reference[] };

const withDefaults =
  (chapterId: string, articleId: string, sources: Reference[]) =>
  (q: Q): QuestionDef => ({ ...q, chapterId, articleId, sources: q.sources ?? sources });

// ───────────────────────── Scale From Zero to Millions ─────────────────────────
const scale = withDefaults("w1-scale", "a-scaling-journey", [
  { kind: "book", label: "SDI Vol. 1, Ch. 1" },
  { kind: "primer", label: "System Design Primer: Load balancer, Replication, Cache" },
]);

export const SCALE_QUESTIONS: QuestionDef[] = [
  scale({
    id: "q-scale-01", topicId: "t-scale-tiers", round: "requirements", difficulty: 1,
    context: "PawPal runs its web app and MySQL on one VM. TV coverage will bring a 1000× traffic spike.",
    prompt: "Which requirement should PawPal's architect pin down FIRST before changing anything?",
    options: [
      { id: "a", text: "Which JavaScript framework the front end uses", why: "Front-end framework choice doesn't change server capacity or availability for the spike." },
      { id: "b", text: "Expected peak traffic and how much downtime is acceptable", why: "Correct: peak load and availability targets decide how far along the scaling journey you need to go." },
      { id: "c", text: "Whether to rewrite the backend in Go", why: "A rewrite is a solution, not a requirement, and takes far longer than the spike allows." },
      { id: "d", text: "The colour of the adoption button", why: "A product detail with no bearing on scaling." },
    ],
    correct: "b",
    explanation: "Requirements before solutions. Peak traffic (a non-functional requirement) and acceptable downtime (availability) determine whether you need replicas, a CDN, autoscaling, or just a bigger box.",
    realWorld: "Teams preparing for launch events (product launches, ticket sales) run capacity reviews that start from expected peak RPS and an availability target.",
  }),
  scale({
    id: "q-scale-02", topicId: "t-scale-tiers", round: "high-level", difficulty: 1,
    prompt: "What is the main benefit of moving the database off the web server onto its own machine?",
    options: [
      { id: "a", text: "Queries become automatically cached", why: "Separating machines does not add caching by itself." },
      { id: "b", text: "It eliminates the need for backups", why: "Backups are still required; a dedicated DB server can still lose data." },
      { id: "c", text: "Web and data tiers can be scaled and tuned independently", why: "Correct: each tier gets its own resources and can grow on its own schedule." },
      { id: "d", text: "It guarantees zero downtime", why: "Two single servers are still two single points of failure." },
    ],
    correct: "c",
    explanation: "Splitting tiers removes resource contention and lets you add web servers without touching the database, or give the database more memory without over-provisioning the web tier.",
    realWorld: "Almost every managed cloud setup starts here: an app service plus a separately managed database instance.",
  }),
  scale({
    id: "q-scale-03", topicId: "t-scale-tiers", round: "deep-dive", difficulty: 2,
    prompt: "Why do we place web servers on a private network behind the load balancer?",
    options: [
      { id: "a", text: "Private IPs are faster than public IPs", why: "IP type doesn't change speed in any meaningful way." },
      { id: "b", text: "Clients only reach the load balancer, which improves security and lets servers be added or removed freely", why: "Correct: the LB is the single public entry point; servers are unreachable directly and can change without clients noticing." },
      { id: "c", text: "Load balancers cannot talk to public IPs", why: "They can; this is a design choice, not a limitation." },
      { id: "d", text: "It removes the need for HTTPS", why: "TLS is still needed at least between client and load balancer." },
    ],
    correct: "b",
    explanation: "Hiding servers behind the LB shrinks the attack surface and decouples the client-facing address from the server pool, so scaling and failover are invisible to users.",
    realWorld: "Cloud setups typically put instances in private subnets with only the load balancer in a public subnet.",
  }),
  scale({
    id: "q-scale-04", topicId: "t-scale-replication", round: "deep-dive", difficulty: 2,
    context: "Primary-replica MySQL: 1 primary, 3 read replicas. The primary crashes.",
    prompt: "What happens next in a typical setup?",
    options: [
      { id: "a", text: "All reads and writes fail until the primary is repaired", why: "Replicas keep serving reads and one can be promoted." },
      { id: "b", text: "A replica is promoted to primary; some recent writes may need recovery", why: "Correct: promotion restores writes, but replication lag means the newest writes may be missing." },
      { id: "c", text: "Replicas start accepting writes independently and merge later", why: "That's multi-primary replication, which needs conflict resolution and isn't the default." },
      { id: "d", text: "The load balancer turns itself into a database", why: "Load balancers don't store data." },
    ],
    correct: "b",
    explanation: "Failover promotes a replica. Because replication is usually asynchronous, the promoted replica might lag; production systems run recovery scripts or use semi-synchronous replication to limit loss.",
    realWorld: "Managed databases automate this failover, typically in tens of seconds to a couple of minutes.",
  }),
  scale({
    id: "q-scale-05", topicId: "t-scale-cache-cdn", round: "api-data", difficulty: 2,
    prompt: "In cache-aside, what does the application do on a cache MISS?",
    options: [
      { id: "a", text: "Returns an error to the user", why: "A miss is normal; it shouldn't fail the request." },
      { id: "b", text: "Waits for the cache to fetch the data from the database itself", why: "That's read-through, where the cache owns loading." },
      { id: "c", text: "Writes a placeholder to the database", why: "Nothing needs to be written to the DB on a read miss." },
      { id: "d", text: "Reads from the database, then stores the result in the cache", why: "Correct: the app lazily populates the cache after reading the source of truth." },
    ],
    correct: "d",
    explanation: "Cache-aside (lazy loading) keeps the app in control: check cache → on miss read DB → populate cache with a TTL. Only requested data gets cached.",
    realWorld: "The common Redis + SQL pattern in web apps: `GET user:42`, on miss `SELECT`, then `SET user:42 ... EX 300`.",
  }),
  scale({
    id: "q-scale-06", topicId: "t-scale-cache-cdn", round: "bottleneck", difficulty: 2,
    prompt: "Your only cache server restarts and the database CPU spikes to 100%. What is this called and what helps?",
    options: [
      { id: "a", text: "Thundering herd; use multiple cache nodes and request coalescing", why: "Correct: all requests miss at once and stampede the DB. Spreading cache across nodes and collapsing duplicate misses reduces the blast." },
      { id: "b", text: "Split brain; add a second database primary", why: "Split brain is about two nodes both believing they're leader." },
      { id: "c", text: "Cache poisoning; encrypt the cache", why: "Poisoning is about malicious entries, not restarts." },
      { id: "d", text: "Write amplification; use bigger disks", why: "Unrelated to read misses." },
    ],
    correct: "a",
    explanation: "A cold cache sends every read to the database at once. Mitigations: multiple cache nodes (partial loss only), coalescing identical misses, staggered TTLs and warming.",
    realWorld: "Large sites have suffered outages when a cache cluster restart sent full read traffic to databases sized for a 95% hit rate.",
  }),
  scale({
    id: "q-scale-07", topicId: "t-scale-stateless", round: "high-level", difficulty: 2,
    prompt: "What makes a web tier \"stateless\"?",
    options: [
      { id: "a", text: "It never reads from a database", why: "Stateless servers read data all the time; they just don't keep it locally between requests." },
      { id: "b", text: "It uses only GET requests", why: "HTTP methods have nothing to do with server state." },
      { id: "c", text: "Session and user state live in a shared store, so any server can handle any request", why: "Correct: no request depends on hitting a particular server." },
      { id: "d", text: "It runs without memory", why: "Servers still use memory; they just don't keep durable user state in it." },
    ],
    correct: "c",
    explanation: "Moving sessions to Redis/a database lets the load balancer send any request anywhere, enabling autoscaling and safe rolling deploys.",
    realWorld: "Container platforms assume stateless services so they can reschedule pods at any time.",
  }),
  scale({
    id: "q-scale-08", topicId: "t-scale-stateless", round: "bottleneck", difficulty: 3,
    context: "Image uploads are resized synchronously during the HTTP request. During peaks, upload latency hits 12 seconds.",
    prompt: "What is the best next step?",
    options: [
      { id: "a", text: "Increase the HTTP timeout to 60 seconds", why: "Hides the symptom; users still wait and servers stay busy." },
      { id: "b", text: "Store the original, enqueue a resize job and let workers process it asynchronously", why: "Correct: decoupling with a queue absorbs spikes and returns quickly." },
      { id: "c", text: "Shard the database by image size", why: "The bottleneck is CPU-bound resizing, not the database." },
      { id: "d", text: "Disable uploads during peak hours", why: "Removes the feature instead of fixing the bottleneck." },
    ],
    correct: "b",
    explanation: "Message queues let producers and consumers scale independently. The web tier returns once the original is safely stored; workers scale with queue depth.",
    realWorld: "Photo and video platforms run thumbnailing and transcoding as queued background jobs.",
  }),
  scale({
    id: "q-scale-09", topicId: "t-scale-stateless", round: "boss", difficulty: 3,
    context: "PawPal now has LB + 6 stateless web servers, a primary with 3 replicas, Redis cache and a CDN. Writes are growing 40% per month and the primary's disk will be full in 4 months.",
    prompt: "Which move addresses the root problem?",
    options: [
      { id: "a", text: "Add two more read replicas", why: "Replicas copy all data and don't relieve write load or storage on the primary." },
      { id: "b", text: "Increase the cache TTL", why: "Caching helps reads, not write volume or storage." },
      { id: "c", text: "Add more web servers", why: "The web tier isn't the bottleneck." },
      { id: "d", text: "Shard the data by a well-distributed key such as user_id", why: "Correct: sharding splits both write load and storage across multiple primaries." },
    ],
    correct: "d",
    explanation: "When a single primary can't hold the data or the write rate, partition it. Choose a key with even distribution and plan for resharding, hotspots and cross-shard queries.",
    realWorld: "Many large social and SaaS products shard by user or tenant ID after outgrowing a single primary.",
  }),
];

// ───────────────────────── Estimation ─────────────────────────
const est = withDefaults("w1-estimation", "a-napkin-math", [
  { kind: "book", label: "SDI Vol. 1, Ch. 2" },
  { kind: "primer", label: "System Design Primer: Appendix" },
]);

export const ESTIMATION_QUESTIONS: QuestionDef[] = [
  est({
    id: "q-est-01", topicId: "t-est-traffic", round: "requirements", difficulty: 1,
    prompt: "Before estimating storage for Snapnote, which assumption matters MOST?",
    options: [
      { id: "a", text: "Average photo size and how long photos are kept", why: "Correct: bytes per object × objects × retention drives storage." },
      { id: "b", text: "The programming language of the API", why: "Language doesn't change bytes stored." },
      { id: "c", text: "Number of engineers on the team", why: "Team size doesn't affect data volume." },
      { id: "d", text: "Whether the logo is SVG or PNG", why: "A single asset is negligible." },
    ],
    correct: "a",
    explanation: "Storage ≈ new objects/day × size × retention × replication factor. Size and retention are the biggest levers.",
    realWorld: "Cloud storage pricing calculators ask for exactly these inputs.",
  }),
  est({
    id: "q-est-02", topicId: "t-est-traffic", round: "estimation", difficulty: 1,
    context: "20 million DAU, each performing 5 writes per day.",
    prompt: "Roughly what is the average write QPS?",
    options: [
      { id: "a", text: "~100", why: "Too low by ~10×." },
      { id: "b", text: "~10,000", why: "Too high by ~10×." },
      { id: "c", text: "~1,000", why: "Correct: 10⁸ writes/day ÷ ~10⁵ seconds/day ≈ 1,000 QPS." },
      { id: "d", text: "~1,000,000", why: "Off by three orders of magnitude." },
    ],
    correct: "c",
    explanation: "20M × 5 = 100M = 10⁸ writes per day. A day has 86,400 s ≈ 10⁵. 10⁸ / 10⁵ = 10³ ≈ 1,000 QPS (precisely ~1,157).",
    realWorld: "Rounding 86,400 to 100,000 is standard practice; it slightly overestimates load, which is the safe direction.",
  }),
  est({
    id: "q-est-03", topicId: "t-est-traffic", round: "estimation", difficulty: 2,
    context: "Average QPS is 6,000. Traffic peaks in the evening at about 3× average.",
    prompt: "What QPS should you design the read path for?",
    options: [
      { id: "a", text: "6,000", why: "Average traffic: you'd fall over every evening." },
      { id: "b", text: "~18,000 plus headroom", why: "Correct: design for peak, then add margin for growth and failure of a node." },
      { id: "c", text: "2,000", why: "That divides by the peak factor instead of multiplying." },
      { id: "d", text: "600,000", why: "Massive over-provisioning; 100× cost." },
    ],
    correct: "b",
    explanation: "Capacity must cover peak, not average, plus headroom (e.g. N+1 servers so one failure during peak is survivable).",
    realWorld: "Retail and streaming services plan around predictable daily peaks and seasonal events.",
  }),
  est({
    id: "q-est-04", topicId: "t-est-storage", round: "estimation", difficulty: 2,
    context: "20M photos uploaded per day, 500 KB average, kept forever, stored with 3× replication.",
    prompt: "Approximately how much raw storage per year?",
    options: [
      { id: "a", text: "~11 PB", why: "Correct: 10 TB/day × 365 ≈ 3.65 PB, × 3 replicas ≈ 11 PB." },
      { id: "b", text: "~11 TB", why: "Off by 1000× (TB vs PB)." },
      { id: "c", text: "~3.65 PB", why: "Forgot the 3× replication factor." },
      { id: "d", text: "~110 PB", why: "Over by 10×." },
    ],
    correct: "a",
    explanation: "20M × 0.5 MB = 10M MB = 10 TB/day. × 365 = 3,650 TB ≈ 3.65 PB. × 3 ≈ 11 PB/year.",
    realWorld: "Object stores often use erasure coding instead of 3 full copies to reduce this overhead to ~1.5×.",
  }),
  est({
    id: "q-est-05", topicId: "t-est-latency", round: "deep-dive", difficulty: 2,
    prompt: "Which is the correct ordering from FASTEST to SLOWEST?",
    options: [
      { id: "a", text: "SSD read → memory read → cross-continent round trip", why: "Memory is faster than SSD." },
      { id: "b", text: "Memory read → SSD read → cross-continent round trip", why: "Correct: ~100 ns, then tens to hundreds of µs, then ~150 ms." },
      { id: "c", text: "Cross-continent round trip → memory read → SSD read", why: "Network across continents is by far the slowest." },
      { id: "d", text: "Memory read → cross-continent round trip → SSD read", why: "An SSD read is far faster than an intercontinental round trip." },
    ],
    correct: "b",
    explanation: "Memory ~100 ns, SSD random read ~16–150 µs, intercontinental RTT ~150 ms. Each step is roughly 1000× slower than the previous.",
    realWorld: "This is why we cache in memory and serve users from nearby regions.",
  }),
  est({
    id: "q-est-06", topicId: "t-est-storage", round: "bottleneck", difficulty: 2,
    context: "Reads average 6,000 QPS, each returning a 500 KB photo, all served from origin.",
    prompt: "What's the approximate egress, and what's the obvious fix?",
    options: [
      { id: "a", text: "~3 MB/s; no fix needed", why: "Off by 1000×." },
      { id: "b", text: "~3 TB/s; switch to UDP", why: "Off by 1000× and UDP doesn't reduce bytes." },
      { id: "c", text: "~30 GB/s; compress JSON", why: "Off by 10×, and photos are already compressed." },
      { id: "d", text: "~3 GB/s; serve images from a CDN", why: "Correct: 6,000 × 0.5 MB = 3,000 MB/s ≈ 3 GB/s. A CDN offloads most of it." },
    ],
    correct: "d",
    explanation: "3 GB/s ≈ 24 Gbps of sustained egress from origin is expensive and fragile. A CDN serves popular images from the edge and cuts origin egress dramatically.",
    realWorld: "Media-heavy apps routinely serve the vast majority of image bytes from CDN edges.",
  }),
  est({
    id: "q-est-07", topicId: "t-est-latency", round: "api-data", difficulty: 1,
    prompt: "2³⁰ bytes is approximately:",
    options: [
      { id: "a", text: "1 MB", why: "That's 2²⁰." },
      { id: "b", text: "1 GB", why: "Correct: 2³⁰ ≈ 1.07 billion bytes." },
      { id: "c", text: "1 TB", why: "That's 2⁴⁰." },
      { id: "d", text: "1 KB", why: "That's 2¹⁰." },
    ],
    correct: "b",
    explanation: "Each step of 2¹⁰ multiplies by ~1,000: KB (2¹⁰), MB (2²⁰), GB (2³⁰), TB (2⁴⁰), PB (2⁵⁰).",
    realWorld: "Memory sizing for caches is usually done in these units, e.g. \"the hot set is ~200 GB\".",
  }),
  est({
    id: "q-est-08", topicId: "t-est-traffic", round: "boss", difficulty: 3,
    context: "Writes: ~200 QPS. Reads: ~6,000 QPS. Storage growth: ~11 PB/year.",
    prompt: "Which conclusion is best supported by these estimates?",
    options: [
      { id: "a", text: "Writes need sharding immediately", why: "200 write QPS of metadata fits on a single well-tuned relational primary." },
      { id: "b", text: "Everything fits on one server", why: "11 PB/year of photos clearly doesn't." },
      { id: "c", text: "Photos belong in object storage + CDN; metadata can start on a relational DB with replicas and cache", why: "Correct: storage and egress dominate; metadata load is modest." },
      { id: "d", text: "Use an in-memory database for photos", why: "Petabytes in RAM is wildly expensive and unnecessary." },
    ],
    correct: "c",
    explanation: "Estimates tell you which part is hard. Here it's bytes, not QPS: blob storage + CDN for media; ordinary relational DB for metadata with read scaling.",
    realWorld: "This split (object storage for blobs, database for metadata) is the default design for photo and file apps.",
  }),
];

// ───────────────────────── Interview Framework ─────────────────────────
const fw = withDefaults("w1-framework", "a-interview-framework", [
  { kind: "book", label: "SDI Vol. 1, Ch. 3" },
  { kind: "primer", label: "System Design Primer: How to approach a system design interview" },
]);

export const FRAMEWORK_QUESTIONS: QuestionDef[] = [
  fw({
    id: "q-fw-01", topicId: "t-fw-scope", round: "requirements", difficulty: 1,
    context: "Interviewer: \"Design a ride-hailing app.\"",
    prompt: "What's the best first move?",
    options: [
      { id: "a", text: "Draw the microservices architecture you used at your last job", why: "Jumps to a solution without knowing the problem." },
      { id: "b", text: "Start writing the matching algorithm in code", why: "Too deep, too early." },
      { id: "c", text: "Ask clarifying questions: core features, scale, regions, platforms", why: "Correct: scope first so you design the right thing." },
      { id: "d", text: "Ask the interviewer how they would design it", why: "Collaboration is good, but you're expected to drive." },
    ],
    correct: "c",
    explanation: "Step 1 is understanding the problem and establishing scope. Ask questions that change the design and write down assumptions.",
    realWorld: "Real design docs start with a Context and Requirements section for the same reason.",
  }),
  fw({
    id: "q-fw-02", topicId: "t-fw-scope", round: "requirements", difficulty: 1,
    prompt: "Which of these is a NON-functional requirement?",
    options: [
      { id: "a", text: "Riders can request a ride", why: "That's a feature: functional." },
      { id: "b", text: "Drivers can accept or decline a trip", why: "Functional: describes behaviour." },
      { id: "c", text: "Riders see the fare before confirming", why: "Functional." },
      { id: "d", text: "Driver locations update within 2 seconds at 1M concurrent drivers", why: "Correct: latency + scale are qualities of the system, not features." },
    ],
    correct: "d",
    explanation: "Functional = what the system does. Non-functional = how well: latency, throughput, availability, consistency, durability, security.",
    realWorld: "SLOs (e.g. p99 latency < 200 ms) are non-functional requirements made measurable.",
  }),
  fw({
    id: "q-fw-03", topicId: "t-fw-scope", round: "estimation", difficulty: 2,
    context: "The interviewer says: \"Assume whatever scale you think is reasonable.\"",
    prompt: "What should you do?",
    options: [
      { id: "a", text: "State a concrete assumption (e.g. 10M DAU, 1M concurrent drivers) and proceed", why: "Correct: explicit numbers anchor the design and can be revisited." },
      { id: "b", text: "Design for unlimited scale to be safe", why: "Over-engineering, and it hides your judgement." },
      { id: "c", text: "Skip estimation entirely", why: "Without numbers you can't justify component choices." },
      { id: "d", text: "Insist the interviewer provides numbers", why: "Stalls the interview; they've handed you the decision." },
    ],
    correct: "a",
    explanation: "Making reasonable, stated assumptions is a senior skill. Write them down and move on.",
    realWorld: "In real projects, estimates are revisited as real usage data arrives.",
  }),
  fw({
    id: "q-fw-04", topicId: "t-fw-design", round: "high-level", difficulty: 2,
    prompt: "After drawing your initial high-level diagram, what should you do before diving deep?",
    options: [
      { id: "a", text: "Immediately optimise the database indexes", why: "Premature; the interviewer may want a different focus." },
      { id: "b", text: "Walk through a key use case end to end and check the interviewer agrees with the direction", why: "Correct: get buy-in on the blueprint first." },
      { id: "c", text: "Erase it and start over with a better idea", why: "Wastes time; iterate instead." },
      { id: "d", text: "Ask to end the interview early", why: "No." },
    ],
    correct: "b",
    explanation: "Step 2 ends with buy-in. Tracing a request through the design validates it and invites the interviewer to steer.",
    realWorld: "Design reviews similarly walk the main flows before debating details.",
  }),
  fw({
    id: "q-fw-05", topicId: "t-fw-design", round: "api-data", difficulty: 2,
    prompt: "Which API is the most reasonable for a rider requesting a trip?",
    options: [
      { id: "a", text: "GET /requestRide?pickup=..&dropoff=..", why: "Creates state via GET, which should be safe and side-effect free." },
      { id: "b", text: "DELETE /trips", why: "Wrong verb and resource for creation." },
      { id: "c", text: "POST /v1/trips with pickup, dropoff and an idempotency key", why: "Correct: POST creates a resource; the idempotency key makes retries safe." },
      { id: "d", text: "PUT /v1/drivers/{id}/location", why: "That's a driver location update, not a trip request." },
    ],
    correct: "c",
    explanation: "Use POST to create resources, version your API and make creation idempotent so a flaky mobile network doesn't create two trips.",
    realWorld: "Payment and booking APIs commonly accept an `Idempotency-Key` header for exactly this reason.",
  }),
  fw({
    id: "q-fw-06", topicId: "t-fw-design", round: "deep-dive", difficulty: 3,
    prompt: "How should you choose what to deep-dive into?",
    options: [
      { id: "a", text: "Whatever component you know best, regardless of the problem", why: "Comfort isn't relevance." },
      { id: "b", text: "Focus on the riskiest or most distinctive component, or the area the interviewer signals interest in", why: "Correct: depth where it matters shows judgement." },
      { id: "c", text: "Cover every component at equal depth", why: "Not enough time; nothing gets real depth." },
      { id: "d", text: "The logging library", why: "Rarely the crux of a design question." },
    ],
    correct: "b",
    explanation: "For ride-hailing, the crux is location updates and matching at scale, not the login page.",
    realWorld: "Senior engineers spend design-review time on the parts with the highest uncertainty or blast radius.",
  }),
  fw({
    id: "q-fw-07", topicId: "t-fw-wrapup", round: "bottleneck", difficulty: 2,
    prompt: "Which is the strongest wrap-up?",
    options: [
      { id: "a", text: "\"I think that's everything.\"", why: "Misses the chance to show operational maturity." },
      { id: "b", text: "Restating the whole design word for word", why: "Low value; the interviewer saw it." },
      { id: "c", text: "Listing technologies you'd like to learn", why: "Off-topic." },
      { id: "d", text: "Naming bottlenecks and single points of failure, monitoring, and what changes at 10× scale", why: "Correct: shows you can critique and evolve your own design." },
    ],
    correct: "d",
    explanation: "Step 4: identify weaknesses, error cases, operations (metrics, alerts, rollout) and next scale steps.",
    realWorld: "Post-launch reviews ask the same: what will break first and how will we know?",
  }),
  fw({
    id: "q-fw-08", topicId: "t-fw-wrapup", round: "boss", difficulty: 3,
    context: "With 10 minutes left you realise you haven't discussed what happens when the matching service crashes.",
    prompt: "Best response?",
    options: [
      { id: "a", text: "Raise it yourself: describe redundancy, retries and how in-flight requests recover", why: "Correct: proactively addressing failure modes is a strong signal." },
      { id: "b", text: "Hope the interviewer doesn't notice", why: "They will, and it reads as a blind spot." },
      { id: "c", text: "Start a new diagram from scratch", why: "No time; refine instead." },
      { id: "d", text: "Say failures are rare so they don't matter", why: "At scale, failures are constant." },
    ],
    correct: "a",
    explanation: "Senior candidates surface failure modes themselves: replicated stateless matchers, durable request queue, timeouts and retries with idempotency.",
    realWorld: "Incident reviews regularly find that the failure path was the untested one.",
  }),
];
