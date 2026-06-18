import { PrismaClient } from "../generated/prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const globalForPrisma = global as unknown as { prisma: PrismaClient };

let prismaInstance: PrismaClient;

if (typeof window === "undefined") {
  const dbUrlString = process.env.DATABASE_URL || "mysql://root:1234567890@127.0.0.1:3305/secure_scan";
  const dbUrl = new URL(dbUrlString);
  const host = dbUrl.hostname || "127.0.0.1";
  const port = dbUrl.port ? parseInt(dbUrl.port) : 3305;
  const user = dbUrl.username || "root";
  const password = dbUrl.password || "";
  const database = dbUrl.pathname.substring(1) || "secure_scan";

  const adapter = new PrismaMariaDb({
    host,
    port,
    user,
    password,
    database,
    connectionLimit: 10,
  });

  if (process.env.NODE_ENV === "production") {
    prismaInstance = new PrismaClient({ adapter });
  } else {
    if (!globalForPrisma.prisma) {
      globalForPrisma.prisma = new PrismaClient({ adapter });
    }
    prismaInstance = globalForPrisma.prisma;
  }
} else {
  // In the browser, we export a dummy object so client-side bundling doesn't break
  prismaInstance = null as any;
}

export const prisma = prismaInstance;
