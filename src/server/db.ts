import "server-only";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";
import { runMigrations } from "./migrate";
import { syncContent } from "./content-sync";
import { log } from "./log";

function dbConfig() {
  const url = process.env.DATABASE_URL;
  if (url) {
    const u = new URL(url);
    return {
      host: u.hostname,
      port: Number(u.port || 3306),
      user: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
      database: u.pathname.replace(/^\//, ""),
    };
  }
  return {
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "",
  };
}

const globalForDb = globalThis as unknown as { __prisma?: PrismaClient; __dbReady?: Promise<void> };

function createClient() {
  const adapter = new PrismaMariaDb({ ...dbConfig(), connectionLimit: 5, allowPublicKeyRetrieval: true });
  return new PrismaClient({ adapter });
}

export const prisma: PrismaClient = globalForDb.__prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForDb.__prisma = prisma;

/** Applies pending migrations and syncs content once per process. */
export function ensureDb(): Promise<void> {
  if (!globalForDb.__dbReady) {
    globalForDb.__dbReady = (async () => {
      const t = Date.now();
      await runMigrations(prisma);
      await syncContent(prisma);
      log.info("db.ready", { ms: Date.now() - t });
    })().catch((err) => {
      globalForDb.__dbReady = undefined; // retry on next request
      throw err;
    });
  }
  return globalForDb.__dbReady;
}

export async function db(): Promise<PrismaClient> {
  await ensureDb();
  return prisma;
}
