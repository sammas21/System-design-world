import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { MIGRATIONS } from "@/generated/migrations";
import { log } from "./log";

// Applies bundled SQL migrations that have not run yet. Guarded by a MySQL
// named lock so concurrent processes don't race.
export async function runMigrations(prisma: PrismaClient): Promise<void> {
  await prisma.$executeRawUnsafe(
    "CREATE TABLE IF NOT EXISTS `_sq_migrations` (`name` VARCHAR(191) NOT NULL PRIMARY KEY, `applied_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)) DEFAULT CHARACTER SET utf8mb4",
  );
  const rows = await prisma.$queryRawUnsafe<{ name: string }[]>("SELECT `name` FROM `_sq_migrations`");
  const done = new Set(rows.map((r) => r.name));
  const pending = MIGRATIONS.filter((m) => !done.has(m.name));
  if (!pending.length) return;

  const [{ got }] = await prisma.$queryRawUnsafe<{ got: number | bigint }[]>("SELECT GET_LOCK('sq_migrate', 30) AS got");
  if (Number(got) !== 1) throw new Error("Could not acquire migration lock");
  try {
    const again = await prisma.$queryRawUnsafe<{ name: string }[]>("SELECT `name` FROM `_sq_migrations`");
    const doneNow = new Set(again.map((r) => r.name));
    for (const m of MIGRATIONS) {
      if (doneNow.has(m.name)) continue;
      const statements = m.sql
        .split(/;\s*(?:\n|$)/)
        .map((s) => s.replace(/^\s*--.*$/gm, "").trim())
        .filter(Boolean);
      for (const stmt of statements) await prisma.$executeRawUnsafe(stmt);
      await prisma.$executeRawUnsafe("INSERT INTO `_sq_migrations` (`name`) VALUES (?)", m.name);
      log.info("db.migration.applied", { name: m.name, statements: statements.length });
    }
  } finally {
    await prisma.$queryRawUnsafe("SELECT RELEASE_LOCK('sq_migrate')");
  }
}
