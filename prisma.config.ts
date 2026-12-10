import { defineConfig } from "prisma/config";

// DATABASE_URL is only needed for CLI commands that talk to the database
// (migrate diff --from-empty does not). The app itself reads DB_* variables.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL ?? "mysql://user:pass@127.0.0.1:3306/systemquest" },
});
