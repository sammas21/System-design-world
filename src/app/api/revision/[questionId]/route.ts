import { db } from "@/server/db";
import { handler, ok } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";
import { revisionDetail } from "@/server/services/revision";

export const dynamic = "force-dynamic";
export const GET = handler<{ questionId: string }>({ bucket: "read", limit: LIMITS.read }, async (_req, { user, params }) =>
  ok(await revisionDetail(await db(), user!, params.questionId)),
);
