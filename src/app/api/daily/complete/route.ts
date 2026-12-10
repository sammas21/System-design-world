import { db } from "@/server/db";
import { handler, ok } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";
import { completeDaily } from "@/server/services/game";

export const POST = handler({ bucket: "write", limit: LIMITS.write }, async (_req, { user }) => ok(await completeDaily(await db(), user!)));
