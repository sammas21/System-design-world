import { z } from "zod";
import { db } from "@/server/db";
import { handler, ok, parseBody } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";
import { startSession } from "@/server/services/game";

const schema = z.object({
  chapterId: z.string().max(64),
  round: z.enum(["requirements", "estimation", "api-data", "high-level", "deep-dive", "bottleneck", "boss"]).optional(),
});

export const POST = handler({ bucket: "write", limit: LIMITS.write }, async (req, { user }) => {
  const body = await parseBody(req, schema);
  return ok(await startSession(await db(), user!, body.chapterId, body.round), { status: 201 });
});
