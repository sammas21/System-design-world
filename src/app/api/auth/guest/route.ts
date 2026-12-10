import { NextResponse } from "next/server";
import { createSession, guestName } from "@/server/auth";
import { db } from "@/server/db";
import { handler } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";
import { publicUser } from "@/server/services/game";

export const POST = handler({ bucket: "auth", limit: LIMITS.auth, auth: false }, async (req, { user }) => {
  if (user) return NextResponse.json({ user: publicUser(user) });
  const prisma = await db();
  const tz = req.headers.get("x-timezone") ?? "UTC";
  const created = await prisma.user.create({ data: { ...guestName(), isGuest: true, timeZone: validTz(tz) } });
  const res = NextResponse.json({ user: publicUser(created) }, { status: 201 });
  await createSession(created.id, req, res);
  return res;
});

function validTz(tz: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return tz.slice(0, 64);
  } catch {
    return "UTC";
  }
}
