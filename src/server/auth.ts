import "server-only";
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { NextRequest, NextResponse } from "next/server";
import { db } from "./db";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, keylen: number, opts: object) => Promise<Buffer>;

export const SESSION_COOKIE = "sq_session";
const SESSION_DAYS = 180;

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, n, saltB64, keyB64] = stored.split("$");
  if (alg !== "scrypt") return false;
  const expected = Buffer.from(keyB64, "base64url");
  const key = await scrypt(password, Buffer.from(saltB64, "base64url"), expected.length, { N: Number(n), r: 8, p: 1 });
  return key.length === expected.length && timingSafeEqual(key, expected);
}

export async function createSession(userId: string, req: NextRequest, res: NextResponse) {
  const token = randomBytes(32).toString("base64url");
  const prisma = await db();
  await prisma.session.create({
    data: {
      userId,
      tokenHash: sha256(token),
      userAgent: req.headers.get("user-agent")?.slice(0, 255) ?? null,
      expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000),
    },
  });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

export async function destroySession(req: NextRequest, res: NextResponse) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    const prisma = await db();
    await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
  }
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}

export async function getSessionUser(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 128) return null;
  const prisma = await db();
  const session = await prisma.session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!session || session.expiresAt.getTime() < Date.now()) return null;
  if (Date.now() - session.lastSeenAt.getTime() > 3_600_000) {
    await prisma.session.update({ where: { id: session.id }, data: { lastSeenAt: new Date() } });
  }
  return session.user;
}

const ADJ = ["Swift", "Scalable", "Durable", "Elastic", "Atomic", "Lazy", "Eager", "Sharded", "Cached", "Async"];
const NOUN = ["Architect", "Router", "Shard", "Replica", "Broker", "Gateway", "Cache", "Queue", "Ledger", "Node"];
export function guestName(): { username: string; displayName: string } {
  const a = ADJ[randomBytes(1)[0] % ADJ.length];
  const n = NOUN[randomBytes(1)[0] % NOUN.length];
  const num = randomBytes(2).readUInt16BE(0) % 10000;
  return { username: `guest_${randomBytes(6).toString("hex")}`, displayName: `${a} ${n} ${num}` };
}
