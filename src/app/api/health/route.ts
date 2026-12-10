import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { CONTENT_VERSION } from "@/server/content-sync";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const prisma = await db();
    await prisma.$queryRawUnsafe("SELECT 1");
    return NextResponse.json({ ok: true, db: "up", content: CONTENT_VERSION });
  } catch (e) {
    return NextResponse.json({ ok: false, db: "down", error: e instanceof Error ? e.message.slice(0, 120) : "unknown" }, { status: 503 });
  }
}
