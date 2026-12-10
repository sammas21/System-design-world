import { db } from "@/server/db";
import { handler, ok, parseBody } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";
import { answerSchema } from "@/server/schemas";
import { submitAnswer } from "@/server/services/game";

export const POST = handler({ bucket: "answer", limit: LIMITS.answer }, async (req, { user }) => {
  const body = await parseBody(req, answerSchema);
  return ok(await submitAnswer(await db(), user!, body));
});
