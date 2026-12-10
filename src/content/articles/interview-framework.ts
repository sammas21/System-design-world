import type { Article } from "../types";

export const interviewFramework: Article = {
  id: "a-interview-framework",
  topicId: "t-fw-scope",
  chapterId: "w1-framework",
  title: "A Four-Step Framework for System Design Interviews",
  dek: "The interview is a collaborative design session, not a quiz. Structure is how you show judgement under ambiguity.",
  readMinutes: 11,
  tags: ["interview", "requirements", "scope", "high-level design", "deep dive", "wrap-up"],
  sections: [
    {
      key: "what",
      blocks: [
        { type: "p", text: "A system design interview gives you a deliberately vague prompt (\"design a chat app\") and ~45–60 minutes. The **four-step framework** is a time-boxed structure: **(1) understand the problem and scope**, **(2) propose a high-level design and get buy-in**, **(3) deep dive** into the parts that matter most, **(4) wrap up**." },
        { type: "table", headers: ["Step", "Typical time (45 min)"], rows: [["1. Scope", "3–10 min"], ["2. High-level design", "10–15 min"], ["3. Deep dive", "10–25 min"], ["4. Wrap-up", "3–5 min"]] },
      ],
    },
    {
      key: "why",
      blocks: [
        { type: "p", text: "Interviewers are evaluating how you **collaborate, handle ambiguity, make trade-offs and communicate**, not whether you reproduce a reference architecture. Jumping into boxes and arrows without scoping is the single most common red flag: it shows you'd build the wrong thing quickly." },
      ],
    },
    {
      key: "problem",
      blocks: [
        { type: "list", items: ["Ambiguous prompts with hidden requirements.", "Limited time: you can't design everything.", "Demonstrating seniority: knowing what *not* to build."] },
      ],
    },
    {
      key: "internals",
      blocks: [
        { type: "p", text: "**Step 1: Understand and scope.** Ask questions until you can write down:" },
        { type: "list", items: [
          "**Functional requirements:** what users can do (\"send 1:1 messages\", \"see online status\").",
          "**Non-functional requirements:** scale, latency, availability, consistency, durability, security.",
          "**Constraints:** existing infrastructure, team, budget, regulatory requirements, mobile vs web clients.",
          "**Out of scope:** say it out loud (\"I'll skip group video calls\").",
        ] },
        { type: "p", text: "Then do quick estimates for the numbers that drive design." },
        { type: "p", text: "**Step 2: High-level design.** Draw the main components (clients, API layer, services, data stores, caches, queues, CDN). Define core APIs and the data model. Walk through one or two key use cases end to end. *Ask the interviewer whether this is the right direction.*" },
        { type: "p", text: "**Step 3: Deep dive.** Pick the riskiest or most interesting components, often guided by the interviewer: e.g. message ordering for chat, the hash function for a URL shortener, fan-out for a news feed. Discuss alternatives and trade-offs." },
        { type: "p", text: "**Step 4: Wrap up.** Identify bottlenecks and single points of failure, discuss error handling, monitoring, deployment, and how the design changes at 10× scale." },
      ],
    },
    {
      key: "architecture",
      blocks: [
        { type: "flow", title: "Interview data flow", steps: ["Vague prompt", "Questions & assumptions", "Requirements + estimates", "Blueprint + APIs", "Deep dive", "Bottlenecks & next steps"] },
      ],
    },
    {
      key: "approaches",
      blocks: [
        { type: "list", items: [
          "**Breadth-first:** outline every component lightly, then pick depth. Safest default.",
          "**Interviewer-led depth:** ask \"which area would you like to explore?\" after the high-level design.",
          "**Risk-led depth:** go deep where the design is most likely to fail at scale.",
        ] },
      ],
    },
    {
      key: "advantages",
      blocks: [{ type: "list", items: ["Prevents building the wrong system.", "Keeps time under control.", "Gives the interviewer clear signals at each stage."] }],
    },
    {
      key: "disadvantages",
      blocks: [{ type: "list", items: ["Can feel mechanical if you read it like a script.", "Over-long scoping eats deep-dive time."] }],
    },
    {
      key: "tradeoffs",
      blocks: [{ type: "p", text: "Thoroughness vs momentum. Ask the questions that change the design (scale, consistency needs, key features); assume reasonable defaults for the rest and state them." }],
    },
    {
      key: "failures",
      blocks: [
        { type: "list", items: [
          "Designing for 1 billion users when the interviewer said 10,000.",
          "Silent thinking for minutes at a time.",
          "Over-engineering: adding Kafka, Kubernetes and microservices without a requirement that needs them.",
          "Arguing with the interviewer's hints instead of exploring them.",
        ] },
      ],
    },
    {
      key: "use-cases",
      blocks: [{ type: "p", text: "The same structure works for real design reviews and RFCs: context and requirements, proposal, detailed design of risky parts, alternatives considered, rollout and risks." }],
    },
    {
      key: "interview",
      blocks: [
        { type: "qa", q: "What are three questions you'd ask for \"design a news feed\"?", a: "Mobile, web or both? Expected DAU and posts per user? Feed sorted by time or ranked? Media in posts?" },
        { type: "qa", q: "The interviewer says \"you decide\" about scale. What now?", a: "State an assumption with numbers (e.g. 10M DAU) and move on, offering to revisit." },
      ],
    },
    {
      key: "mistakes",
      blocks: [{ type: "list", items: ["Not writing requirements down.", "Ignoring non-functional requirements.", "Deep-diving into a component nobody asked about.", "Never checking in with the interviewer.", "No wrap-up: ending mid-sentence when time runs out."] }],
    },
    {
      key: "related",
      blocks: [{ type: "list", items: ["Back-of-the-envelope estimation", "Requirement Detective game", "Interview Survival mode"] }],
    },
    {
      key: "further",
      blocks: [{ type: "p", text: "Compare the book's four-step framework with the Primer's \"How to approach a system design interview question\". They agree on the essentials: scope first, design second, depth third." }],
    },
  ],
  references: [
    { kind: "book", label: "System Design Interview Vol. 1 (Alex Xu), Ch. 3: A Framework For System Design Interviews" },
    { kind: "primer", label: "System Design Primer: How to approach a system design interview question", url: "https://github.com/donnemartin/system-design-primer#how-to-approach-a-system-design-interview-question" },
    { kind: "original", label: "SYSTEM QUEST timing guidance and examples" },
  ],
  relatedArticleIds: ["a-napkin-math"],
};
