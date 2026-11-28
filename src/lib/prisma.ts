import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function getDatasourceUrl(): string | undefined {
  const envUrl = process.env.DATABASE_URL;
  if (
    envUrl &&
    (envUrl.startsWith("postgresql://") || envUrl.startsWith("postgres://"))
  ) {
    return envUrl;
  }

  // On Vercel serverless, copy the bundled read-only prisma/dev.db to /tmp/dev.db
  // so demo preview works (including temporary writes) without external DB setup.
  if (process.env.VERCEL === "1") {
    const tmpDb = "/tmp/dev.db";
    if (!fs.existsSync(tmpDb)) {
      const sourceDb = path.join(process.cwd(), "prisma", "dev.db");
      if (fs.existsSync(sourceDb)) {
        fs.copyFileSync(sourceDb, tmpDb);
      }
    }
    return `file:${tmpDb}`;
  }

  return envUrl;
}

const datasourceUrl = getDatasourceUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(datasourceUrl ? { datasourceUrl } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
