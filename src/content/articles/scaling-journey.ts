import type { Article } from "../types";

export const scalingJourney: Article = {
  id: "a-scaling-journey",
  topicId: "t-scale-tiers",
  chapterId: "w1-scale",
  title: "The Scaling Journey: From One Server to Millions of Users",
  dek: "Every large system started as one box. This is the order in which the pieces get pulled apart, and why.",
  readMinutes: 14,
  tags: ["load balancer", "replication", "cache", "cdn", "stateless", "sharding", "message queue"],
  sections: [
    {
      key: "what",
      blocks: [
        { type: "p", text: "**Scaling** is the work of keeping latency and availability acceptable while load grows by orders of magnitude. The *scaling journey* is the sequence of architectural moves most web systems go through: split tiers, add redundancy, add caching, push content to the edge, remove state from servers, go multi-region, decouple with queues and finally partition the data." },
        { type: "p", text: "None of these steps is exotic. What makes them interesting is the **order** (each step removes the current bottleneck and exposes the next one) and the **trade-off** each step introduces." },
      ],
    },
    {
      key: "why",
      blocks: [
        { type: "p", text: "A single server is a single point of failure *and* a hard ceiling. You can scale it **vertically** (more CPU, RAM, faster disk) for a while, but vertical scaling has three limits: hardware tops out, price grows faster than capacity, and there is still exactly one machine to fail." },
        { type: "p", text: "**Horizontal scaling** (adding more machines) has no practical ceiling and gives you redundancy for free, but only if the system is designed so work can be spread across machines. Most of the journey is about making that possible." },
        { type: "callout", tone: "tip", text: "Rule of thumb: scale vertically while it's cheap and simple, design for horizontal scaling before you need it." },
      ],
    },
    {
      key: "problem",
      blocks: [
        { type: "list", items: [
          "**Availability:** one machine failing must not take the product down.",
          "**Throughput:** requests per second must grow roughly linearly with hardware.",
          "**Latency:** users far from your data centre, and pages that hit the database many times, must still feel fast.",
          "**Operability:** you must be able to deploy, add capacity and lose a node without a maintenance window.",
        ] },
      ],
    },
    {
      key: "internals",
      blocks: [
        { type: "p", text: "Walk the steps in order. At each step ask: *what is the bottleneck now?*" },
        { type: "list", ordered: true, items: [
          "**Single server.** DNS resolves to one IP; the web app and database run together. Simple, cheap, fragile.",
          "**Separate the data tier.** Move the database to its own server so web and data can be scaled and tuned independently. Choose relational (strong consistency, joins, transactions) unless you have a clear reason not to: unstructured data, extreme write volume, or very low latency key lookups.",
          "**Load balancer + multiple web servers.** Clients hit the load balancer's public IP; web servers sit on a private network. If one web server dies, traffic shifts to the others. Adding capacity becomes \"add a server to the pool\".",
          "**Database replication.** A *primary* accepts writes; *replicas* copy its changes and serve reads. Most products read far more than they write, so this multiplies read capacity. If a replica dies, reads go elsewhere; if the primary dies, a replica is promoted.",
          "**Cache tier.** Keep hot, expensive-to-compute data in memory (e.g. Redis or Memcached). With *cache-aside*, the app checks the cache first, reads the database on a miss and populates the cache.",
          "**CDN.** Serve static assets (images, JS, CSS, video) from edge servers close to users. The origin is only contacted on a miss or after the TTL expires.",
          "**Stateless web tier.** Move session data out of web servers into a shared store (Redis, a database). Any server can handle any request, so autoscaling and rolling deploys become trivial.",
          "**Multiple data centres.** GeoDNS routes users to the nearest region. Each region can take over if another fails, which requires data replication across regions.",
          "**Message queue.** Producers publish jobs (resize this photo, send this email) and workers consume them at their own pace. Spikes are absorbed by the queue instead of the web tier.",
          "**Logging, metrics, automation.** At this size you cannot SSH into boxes to debug. Centralised logs, host and business metrics, CI/CD.",
          "**Shard the database.** When a single primary can't hold the data or the write rate, split rows across many databases by a *sharding key*.",
        ] },
      ],
    },
    {
      key: "architecture",
      blocks: [
        { type: "flow", title: "Read path after the journey", steps: ["User", "GeoDNS", "CDN (static)", "Load balancer", "Stateless web tier", "Cache", "DB replica (read) / Shard"] },
        { type: "flow", title: "Write path with async work", steps: ["Web tier", "DB primary (shard)", "Message queue", "Workers", "Object storage / email / search index"] },
        { type: "p", text: "Notice that state lives only in purpose-built stores: databases, caches, queues, object storage. Web servers own nothing that can't be thrown away." },
      ],
    },
    {
      key: "approaches",
      blocks: [
        { type: "table", headers: ["Decision", "Option A", "Option B"], rows: [
          ["Capacity", "Vertical: bigger box", "Horizontal: more boxes"],
          ["Session state", "Sticky sessions on the LB", "Shared session store, stateless servers"],
          ["Caching strategy", "Cache-aside (lazy)", "Write-through (update cache on write)"],
          ["CDN", "Pull: edge fetches on miss", "Push: you upload content ahead of time"],
          ["Sharding key", "Hash of user_id (even spread)", "Range/geo (locality, risk of hotspots)"],
        ] },
      ],
    },
    {
      key: "advantages",
      blocks: [
        { type: "list", items: [
          "No single point of failure in the web or data tier.",
          "Read capacity grows by adding replicas and cache nodes.",
          "Latency drops for global users thanks to CDN and regional routing.",
          "Spiky background work no longer threatens the request path.",
        ] },
      ],
    },
    {
      key: "disadvantages",
      blocks: [
        { type: "list", items: [
          "More moving parts: more to deploy, monitor and pay for.",
          "Replication lag means a user may not immediately read their own write from a replica.",
          "Caches can serve stale data and become a thundering-herd risk when they empty.",
          "Sharding makes joins, transactions and resharding painful.",
        ] },
      ],
    },
    {
      key: "tradeoffs",
      blocks: [
        { type: "p", text: "Every step trades **simplicity for scale**. Replicas trade freshness for read capacity. Caches trade consistency for latency. Multi-region trades cost and data-consistency complexity for availability. Good designs make these trades explicitly and only when a measured bottleneck demands them." },
        { type: "callout", tone: "info", text: "Read-your-writes trick: after a user writes, route *that user's* reads to the primary for a few seconds, or read from the cache that the write just updated." },
      ],
    },
    {
      key: "failures",
      blocks: [
        { type: "list", items: [
          "**Load balancer failure:** run LBs in an active/passive or active/active pair with a floating IP or DNS failover.",
          "**Primary DB failure:** promote a replica. Risk: writes not yet replicated are lost; the promoted replica may need recovery scripts.",
          "**Cache node failure:** sudden miss storm on the database. Mitigate with multiple cache nodes, request coalescing and gradual warm-up.",
          "**Region outage:** GeoDNS shifts users to a healthy region, which must have spare capacity and recent data.",
          "**Celebrity/hotspot shard:** one shard receives disproportionate load; may need further splitting or a dedicated shard.",
        ] },
      ],
    },
    {
      key: "use-cases",
      blocks: [
        { type: "list", items: [
          "News sites put almost everything behind a CDN and cache because reads dwarf writes.",
          "Photo apps push uploads into object storage and use queues for thumbnailing.",
          "Social networks shard user data by user ID and cache timelines in memory.",
          "E-commerce sites keep carts in a shared session store so any server can complete checkout.",
        ] },
      ],
    },
    {
      key: "interview",
      blocks: [
        { type: "qa", q: "Your web servers are at 90% CPU but the DB is idle. What do you do?", a: "Add web servers behind the load balancer (make sure they're stateless first). Then check whether expensive rendering could be cached." },
        { type: "qa", q: "Reads are slowing the primary database. What are your options, in order?", a: "Add a cache for hot reads, add read replicas, and only then consider sharding." },
        { type: "qa", q: "Why do we make the web tier stateless?", a: "So any server can serve any request: autoscaling, failure of one node and rolling deploys don't log users out or lose carts." },
      ],
    },
    {
      key: "mistakes",
      blocks: [
        { type: "list", items: [
          "Jumping straight to sharding or microservices for a system that fits on one database.",
          "Adding a cache without an expiry or invalidation plan.",
          "Using sticky sessions as a permanent solution, which makes failover and scaling uneven.",
          "Forgetting that the load balancer itself must be redundant.",
          "Ignoring replication lag in flows like \"edit profile, then view profile\".",
        ] },
      ],
    },
    {
      key: "related",
      blocks: [
        { type: "list", items: ["Consistent hashing (how caches and shards pick a node)", "Back-of-the-envelope estimation (how big is \"big\"?)", "Rate limiting (protecting the tier you just scaled)", "CAP theorem (what multi-region forces you to choose)"] },
      ],
    },
    {
      key: "further",
      blocks: [
        { type: "p", text: "Read the matching chapter in the book for the authors' own walkthrough and diagrams, and the System Design Primer sections on load balancers, replication and caching." },
      ],
    },
  ],
  references: [
    { kind: "book", label: "System Design Interview Vol. 1 (Alex Xu), Ch. 1: Scale From Zero To Millions Of Users" },
    { kind: "primer", label: "System Design Primer: Load balancer, Database, Cache, CDN", url: "https://github.com/donnemartin/system-design-primer" },
    { kind: "original", label: "SYSTEM QUEST original explanation and examples" },
  ],
  relatedArticleIds: ["a-napkin-math", "a-consistent-hashing"],
};
