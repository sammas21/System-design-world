import type { Article } from "../types";

export const napkinMath: Article = {
  id: "a-napkin-math",
  topicId: "t-est-traffic",
  chapterId: "w1-estimation",
  title: "Napkin Math: Estimating QPS, Storage and Bandwidth",
  dek: "You don't need exact numbers. You need the right order of magnitude, fast, with your assumptions written down.",
  readMinutes: 12,
  tags: ["estimation", "qps", "storage", "bandwidth", "latency", "capacity planning"],
  sections: [
    {
      key: "what",
      blocks: [
        { type: "p", text: "**Back-of-the-envelope estimation** is quick, approximate arithmetic that tells you whether a design is plausible: how many requests per second, how much storage per year, how much network egress, how many servers. The goal is the **order of magnitude**, not precision." },
      ],
    },
    {
      key: "why",
      blocks: [
        { type: "p", text: "Numbers decide architecture. 50 writes per second fit on a single MySQL primary; 500,000 writes per second do not. 2 TB of data fits on one machine; 2 PB requires a distributed store. Without an estimate you can't tell which design you're in." },
      ],
    },
    {
      key: "problem",
      blocks: [
        { type: "list", items: [
          "Choosing between a single database and a sharded/distributed one.",
          "Deciding whether a cache can hold the working set in memory.",
          "Sizing CDN and egress costs before launch.",
          "Spotting impossible requirements early (e.g. sub-millisecond cross-continent latency).",
        ] },
      ],
    },
    {
      key: "internals",
      blocks: [
        { type: "p", text: "The standard pipeline from users to load:" },
        { type: "list", ordered: true, items: [
          "**DAU** = MAU × daily-active ratio (often 20–60%).",
          "**Requests/day** = DAU × actions per user per day.",
          "**Average QPS** = requests/day ÷ 86,400. Round 86,400 to **~100,000** (10⁵) for speed; it overestimates slightly, which is safe.",
          "**Peak QPS** = average × peak factor (2–3× for most consumer apps, more for event-driven spikes).",
          "Split into **reads and writes** using the read/write ratio.",
          "**Storage/day** = writes/day × bytes per write; multiply by retention (days) and **replication factor** (often 3).",
          "**Bandwidth** = QPS × bytes per response (ingress for writes, egress for reads).",
        ] },
        { type: "code", lang: "text", caption: "Worked example: a photo-journaling app", code: "MAU 50M, 40% daily → DAU 20M\nEach user posts 1 photo/day, views 30 photos/day\nWrites: 20M/day ÷ 10^5 s ≈ 200 QPS   (peak ×3 ≈ 600)\nReads: 600M/day ÷ 10^5 s ≈ 6,000 QPS (peak ×3 ≈ 18,000)\nPhoto 500 KB → 20M × 0.5 MB = 10 TB/day\n10 TB × 365 ≈ 3.65 PB/year, ×3 replicas ≈ 11 PB/year\nEgress: 6,000 × 0.5 MB ≈ 3 GB/s average" },
      ],
    },
    {
      key: "architecture",
      blocks: [
        { type: "table", caption: "Powers of two you should know", headers: ["Power", "Approx.", "Name"], rows: [
          ["2¹⁰", "1 thousand", "1 KB"],
          ["2²⁰", "1 million", "1 MB"],
          ["2³⁰", "1 billion", "1 GB"],
          ["2⁴⁰", "1 trillion", "1 TB"],
          ["2⁵⁰", "1 quadrillion", "1 PB"],
        ] },
        { type: "table", caption: "Latency orders of magnitude (approximate, modern hardware)", headers: ["Operation", "Rough time"], rows: [
          ["L1 cache reference", "~1 ns"],
          ["Main memory reference", "~100 ns"],
          ["Read 1 MB sequentially from memory", "~a few µs to ~10 µs"],
          ["Round trip within a data centre", "~0.5 ms"],
          ["SSD random read", "~16–150 µs"],
          ["Read 1 MB sequentially from SSD", "~50 µs–1 ms"],
          ["Disk (HDD) seek", "~2–10 ms"],
          ["Packet round trip across continents", "~150 ms"],
        ] },
        { type: "callout", tone: "info", text: "The lesson isn't the exact numbers: memory is ~1000× faster than SSD random access, which is far faster than HDD seeks, and the network across oceans costs a noticeable fraction of a second." },
      ],
    },
    {
      key: "approaches",
      blocks: [
        { type: "list", items: [
          "**Top-down:** start from users and derive load (the pipeline above). Best for new products.",
          "**Bottom-up:** start from what one server can do (e.g. ~1,000–10,000 simple QPS per app server) and derive how many you need.",
          "**Reference-class:** compare to a known system (\"about the size of a mid-sized SaaS\") and sanity-check.",
        ] },
      ],
    },
    {
      key: "advantages",
      blocks: [
        { type: "list", items: ["Fast: minutes, not days.", "Makes assumptions explicit so others can challenge them.", "Reveals which component dominates cost or risk."] },
      ],
    },
    {
      key: "disadvantages",
      blocks: [
        { type: "list", items: ["Easy to be off by 10× if one assumption is wrong.", "Ignores distribution: averages hide hotspots and long tails.", "Not a substitute for load testing."] },
      ],
    },
    {
      key: "tradeoffs",
      blocks: [
        { type: "p", text: "Precision vs speed. In an interview or an early design review, a clearly labelled assumption and a round number beat a precise number that took 15 minutes. Spend precision only on the number that decides the architecture." },
      ],
    },
    {
      key: "failures",
      blocks: [
        { type: "list", items: [
          "Forgetting **peak** traffic and sizing for the average, then falling over during the evening rush.",
          "Forgetting **replication** and backups, underestimating storage by 3× or more.",
          "Forgetting **metadata and indexes**, which can be a large fraction of total storage for small objects.",
          "Unit errors: bits vs bytes in bandwidth (network links are quoted in bits per second).",
        ] },
      ],
    },
    {
      key: "use-cases",
      blocks: [
        { type: "list", items: ["Budget planning for cloud spend.", "Deciding cache cluster size from the hot working set.", "Choosing between SQL and a wide-column store.", "Setting rate-limit thresholds per tenant."] },
      ],
    },
    {
      key: "interview",
      blocks: [
        { type: "qa", q: "100M DAU, 10 requests each per day. Average QPS?", a: "10⁹ requests/day ÷ ~10⁵ s ≈ 10,000 QPS. Peak maybe 20,000–30,000." },
        { type: "qa", q: "Each tweet is 300 bytes of text plus metadata; 500M tweets/day. Text storage per year?", a: "Say ~1 KB with metadata: 500 GB/day → ~180 TB/year before replication." },
      ],
    },
    {
      key: "mistakes",
      blocks: [
        { type: "list", items: ["Doing long division out loud instead of rounding.", "Not writing down units.", "Not stating assumptions before computing.", "Estimating things that don't affect the design."] },
      ],
    },
    {
      key: "related",
      blocks: [{ type: "list", items: ["Scaling journey", "Caching & working-set size", "Sharding", "Rate limiting thresholds"] }],
    },
    {
      key: "further",
      blocks: [{ type: "p", text: "The book chapter on estimation and the Primer's appendix tables (powers of two, latency numbers) are the canonical cheat sheets. Re-derive them yourself until they stick." }],
    },
  ],
  references: [
    { kind: "book", label: "System Design Interview Vol. 1 (Alex Xu), Ch. 2: Back-of-the-envelope Estimation" },
    { kind: "primer", label: "System Design Primer: Appendix (powers of two, latency numbers)", url: "https://github.com/donnemartin/system-design-primer#appendix" },
    { kind: "original", label: "SYSTEM QUEST worked examples" },
  ],
  relatedArticleIds: ["a-scaling-journey", "a-interview-framework"],
};
