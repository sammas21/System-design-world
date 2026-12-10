import { z } from "zod";
import { db } from "@/server/db";
import { handler, ok, parseBody } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";
import { publicUser } from "@/server/services/game";

const schema = z.object({ displayName: z.string().trim().min(2).max(40).optional(), timeZone: z.string().max(64).optional() });

export const PATCH = handler({ bucket: "write", limit: LIMITS.write }, async (req, { user }) => {
  const body = await parseBody(req, schema);
  let timeZone: string | undefined;
  if (body.timeZone) {
    try {
      new Intl.DateTimeFormat("en", { timeZone: body.timeZone });
      timeZone = body.timeZone;
    } catch {}
  }
  const prisma = await db();
  const updated = await prisma.user.update({ where: { id: user!.id }, data: { displayName: body.displayName, timeZone } });
  return ok({ user: publicUser(updated) });
});
