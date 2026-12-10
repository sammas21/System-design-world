import { db } from "@/server/db";
import { handler, ok } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";
import { listRevision } from "@/server/services/revision";

export const dynamic = "force-dynamic";
export const GET = handler({ bucket: "read", limit: LIMITS.read }, async (_req, { user }) => ok({ items: await listRevision(await db(), user!) }));
