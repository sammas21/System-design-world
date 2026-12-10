import { NextResponse } from "next/server";
import { destroySession } from "@/server/auth";
import { handler } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";

export const POST = handler({ bucket: "auth", limit: LIMITS.auth, auth: false }, async (req) => {
  const res = NextResponse.json({ ok: true });
  await destroySession(req, res);
  return res;
});
