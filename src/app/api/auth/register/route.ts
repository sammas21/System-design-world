import { NextResponse } from "next/server";
import { createSession, hashPassword } from "@/server/auth";
import { db } from "@/server/db";
import { handler, HttpError, parseBody } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";
import { registerSchema } from "@/server/schemas";
import { publicUser } from "@/server/services/game";

// Claims the current guest profile (keeping all progress) or creates a new account.
export const POST = handler({ bucket: "auth", limit: LIMITS.auth, auth: false }, async (req, { user }) => {
  const body = await parseBody(req, registerSchema);
  const prisma = await db();
  const taken = await prisma.user.findUnique({ where: { username: body.username } });
  if (taken) throw new HttpError(409, "username_taken", "That username is taken.");
  const passwordHash = await hashPassword(body.password);
  if (user && user.isGuest) {
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { username: body.username, passwordHash, isGuest: false, displayName: body.displayName ?? user.displayName },
    });
    return NextResponse.json({ user: publicUser(updated) });
  }
  const created = await prisma.user.create({
    data: { username: body.username, passwordHash, isGuest: false, displayName: body.displayName ?? body.username },
  });
  const res = NextResponse.json({ user: publicUser(created) }, { status: 201 });
  await createSession(created.id, req, res);
  return res;
});
