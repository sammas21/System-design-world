import { db } from "@/server/db";
import { handler, ok } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";
import { completeSession } from "@/server/services/game";

export const POST = handler<{ id: string }>({ bucket: "write", limit: LIMITS.write }, async (_req, { user, params }) =>
  ok(await completeSession(await db(), user!, params.id)),
);
