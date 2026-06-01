import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Force fresh client to pick up schema changes
const freshClient = new PrismaClient({ log: ['query'] })

export const db =
  globalForPrisma.prisma ??
  freshClient

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
