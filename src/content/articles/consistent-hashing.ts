import type { Article } from "../types";

export const consistentHashing: Article = {
  id: "a-consistent-hashing",
  topicId: "t-ch-ring",
  chapterId: "w2-consistent-hashing",
  title: "Consistent Hashing: Moving Less Data When Clusters Change",
  dek: "Modulo hashing is perfect until the day you add a server. Consistent hashing makes that day boring.",
  readMinutes: 12,
  tags: ["consistent hashing", "hash ring", "virtual nodes", "sharding", "cache cluster"],
  sections: [
    {
      key: "what",
      blocks: [
        { type: "p", text: "**Consistent hashing** maps both keys and servers onto the same circular hash space (a *ring*). A key belongs to the first server found moving **clockwise** from the key's position. When a server is added or removed, only the keys in the affected arc move, on average **k/n** keys for k keys and n servers." },
      ],
    },
    {
      key: "why",
      blocks: [
        { type: "p", text: "With `server = hash(key) % n`, changing *n* changes the result for almost every key. For a cache cluster, that means a near-100% miss rate the moment you scale, so the database receives the full read load at once." },
        { type: "code", lang: "text", caption: "Why modulo hurts", code: "hash(key) = 17\n17 % 4 = 1  → server 1\n17 % 5 = 2  → server 2   (moved!)\nOn average, going from n to n+1 servers remaps n/(n+1) of keys." },
      ],
    },
    {
      key: "problem",
      blocks: [{ type: "p", text: "It solves the **rehashing problem**: redistributing data with minimal movement when nodes join, leave or fail, which matters for caches, sharded databases, distributed key-value stores and load balancers that need affinity." }],
    },
    {
      key: "internals",
      blocks: [
        { type: "list", ordered: true, items: [
          "Pick a hash function with a large output space (e.g. a 32- or 64-bit hash; the original papers used SHA-1's 160-bit space).",
          "Hash each server's identifier onto the ring.",
          "Hash each key onto the ring and walk clockwise to the first server.",
          "Add a server: it takes over only the keys between its predecessor and itself.",
          "Remove a server: its keys move to its clockwise successor only.",
        ] },
        { type: "p", text: "**Problem:** with few servers, positions are random, so partitions are uneven, and one server's departure dumps all its load on one neighbour." },
        { type: "p", text: "**Virtual nodes:** each physical server is placed on the ring many times (e.g. 100–200 virtual nodes). Partitions become small and numerous, so load evens out, and a departing server's keys are spread across many successors. More powerful machines can be given more virtual nodes." },
        { type: "code", lang: "ts", caption: "Lookup with a sorted ring", code: "// ring: sorted array of { pos, server }\nfunction owner(key: string): string {\n  const h = hash32(key);\n  let i = lowerBound(ring, h); // first pos >= h\n  if (i === ring.length) i = 0; // wrap around\n  return ring[i].server;\n}" },
      ],
    },
    {
      key: "architecture",
      blocks: [
        { type: "flow", title: "Request routing", steps: ["Client / router", "hash(key)", "Binary search on ring", "Owning node (+ N-1 successors for replicas)"] },
        { type: "p", text: "For replication, a key is stored on the first **N distinct physical** servers clockwise, skipping virtual nodes that belong to a server already chosen." },
      ],
    },
    {
      key: "approaches",
      blocks: [
        { type: "table", headers: ["Scheme", "Keys moved on change", "Balance"], rows: [
          ["Modulo hashing", "~all", "Even"],
          ["Ring, no virtual nodes", "~k/n", "Can be very uneven"],
          ["Ring + virtual nodes", "~k/n, spread out", "Good (tunable)"],
          ["Rendezvous (HRW) hashing", "~k/n", "Good; O(n) per lookup"],
          ["Jump consistent hash", "~k/n", "Excellent; buckets must be numbered sequentially"],
        ] },
      ],
    },
    {
      key: "advantages",
      blocks: [{ type: "list", items: ["Minimal data movement on scaling.", "Natural support for replication (successors).", "Hotspot mitigation via virtual nodes.", "Weighted capacity per server."] }],
    },
    {
      key: "disadvantages",
      blocks: [{ type: "list", items: ["More complex than modulo.", "Ring metadata must be shared and kept consistent across clients.", "Doesn't fix a single hot *key*, only hot ranges."] }],
    },
    {
      key: "tradeoffs",
      blocks: [{ type: "p", text: "More virtual nodes → better balance, but more metadata and slower ring rebuilds. Typical systems choose a few hundred per server and measure the standard deviation of load." }],
    },
    {
      key: "failures",
      blocks: [
        { type: "list", items: [
          "**Node failure:** successor absorbs load; with virtual nodes this is spread across many servers.",
          "**Stale ring views:** two clients disagree on ownership during membership changes; use a coordination service or gossip with versioned membership.",
          "**Celebrity key:** a single key's traffic exceeds one node; needs key-level replication or request coalescing.",
        ] },
      ],
    },
    {
      key: "use-cases",
      blocks: [{ type: "list", items: ["Dynamo-style key-value stores (partitioning component).", "Wide-column databases distributing token ranges.", "Distributed caches with client-side sharding.", "Load balancers keeping session affinity while scaling."] }],
    },
    {
      key: "interview",
      blocks: [
        { type: "qa", q: "You add a 5th node to a 4-node ring. Roughly what fraction of keys move?", a: "About 1/5: the new node takes over a share of the ring from its neighbours." },
        { type: "qa", q: "Why virtual nodes?", a: "To balance partition sizes and spread a failed node's load across many servers." },
      ],
    },
    {
      key: "mistakes",
      blocks: [{ type: "list", items: ["Saying consistent hashing makes *all* keys stay put (some must move).", "Forgetting to skip duplicate physical nodes when choosing replicas.", "Using a weak hash that clusters positions."] }],
    },
    {
      key: "related",
      blocks: [{ type: "list", items: ["Sharding", "Key-value store design", "Replication & quorums", "Load balancing"] }],
    },
    {
      key: "further",
      blocks: [{ type: "p", text: "Read the book chapter, then the original consistent hashing paper (Karger et al., 1997) and the Dynamo paper (DeCandia et al., 2007) for how it's used in production." }],
    },
  ],
  references: [
    { kind: "book", label: "System Design Interview Vol. 1 (Alex Xu), Ch. 5: Design Consistent Hashing" },
    { kind: "primer", label: "System Design Primer: Sharding", url: "https://github.com/donnemartin/system-design-primer#sharding" },
    { kind: "original", label: "SYSTEM QUEST explanation and code" },
  ],
  relatedArticleIds: ["a-scaling-journey", "a-rate-limiting"],
};
