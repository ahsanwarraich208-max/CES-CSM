import { PrismaClient } from "@prisma/client";

// Use a schema-versioned cache key so hot reload does not reuse a client
// generated before the internal calendar gained its executed field.
const globalForPrisma = globalThis as unknown as { prismaCalendarV2?: PrismaClient };

export const prisma =
  globalForPrisma.prismaCalendarV2 ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prismaCalendarV2 = prisma;
