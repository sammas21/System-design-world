import { NextResponse } from "next/server";
import { createSession, destroySession, verifyPassword } from "@/server/auth";
import { db } from "@/server/db";
import { handler, HttpError, parseBody } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";
import { credentialsSchema } from "@/server/schemas";
import { publicUser } from "@/server/services/game";

export const POST = handler({ bucket: "auth", limit: LIMITS.auth, auth: false }, async (req) => {
  const body = await parseBody(req, credentialsSchema);
  const prisma = await db();
  const user = await prisma.user.findUnique({ where: { username: body.username } });
  const valid = !!user?.passwordHash && (await verifyPassword(body.password, user.passwordHash));
  if (!user || !valid) throw new HttpError(401, "invalid_credentials", "Wrong username or password.");
  const res = NextResponse.json({ user: publicUser(user) });
  await destroySession(req, res);
  await createSession(user.id, req, res);
  return res;
});
