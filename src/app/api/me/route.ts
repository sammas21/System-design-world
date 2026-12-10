import { db } from "@/server/db";
import { handler, ok } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";
import { getMe } from "@/server/services/progress";

export const dynamic = "force-dynamic";

export const GET = handler({ bucket: "read", limit: LIMITS.read }, async (_req, { user }) => ok(await getMe(await db(), user!)));
