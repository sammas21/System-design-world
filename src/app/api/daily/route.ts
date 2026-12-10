import { db } from "@/server/db";
import { handler, ok } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";
import { getDaily } from "@/server/services/game";

export const dynamic = "force-dynamic";
export const GET = handler({ bucket: "read", limit: LIMITS.read }, async (_req, { user }) => ok(await getDaily(await db(), user!)));
