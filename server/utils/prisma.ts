import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../../app/generated/prisma/client'
const globalDb = globalThis as unknown as { weddingPrisma?: PrismaClient }
export const prisma =
  globalDb.weddingPrisma ??
  new PrismaClient({
    adapter: new PrismaPg({
      connectionString:
        process.env.DATABASE_POSTGRES_URL || process.env.DATABASE_URL,
    }),
  })
if (process.env.NODE_ENV !== 'production') globalDb.weddingPrisma = prisma
