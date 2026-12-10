import { z } from "zod";
import { db } from "@/server/db";
import { handler, HttpError, ok, parseBody } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";
import { answerSchema } from "@/server/schemas";
import { submitAnswer } from "@/server/services/game";

const schema = z.object({ attempts: z.array(answerSchema).max(100) });

// Replays answers made offline. Each attempt carries a device-generated
// idempotency key, so retried batches never double-count XP or attempts.
export const POST = handler({ bucket: "sync", limit: LIMITS.sync }, async (req, { user }) => {
  const { attempts } = await parseBody(req, schema);
  const prisma = await db();
  const results = [];
  for (const a of attempts) {
    try {
      const r = await submitAnswer(prisma, user!, { ...a, offline: true });
      results.push({ clientAttemptId: a.clientAttemptId, ok: true, isCorrect: r.isCorrect, xpAwarded: r.xpAwarded, duplicate: r.duplicate });
    } catch (e) {
      const permanent = e instanceof HttpError && e.status < 500;
      results.push({ clientAttemptId: a.clientAttemptId, ok: false, permanent, error: e instanceof HttpError ? e.code : "error" });
    }
  }
  return ok({ results });
});
