import type { Prisma, User } from '../../app/generated/prisma/client'
import { prisma } from './prisma'
import { HOUR, regenerateBoosters } from './game'
export async function withUser<T>(
  id: string,
  action: (tx: Prisma.TransactionClient, user: User, now: number) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(
    async (tx) => {
      const now = Date.now()
      await tx.user.upsert({
        where: { id },
        create: {
          id,
          lastClaimedHour: Math.floor(now / HOUR),
          boostersCount: 5,
        },
        update: {},
      })
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id}::uuid FOR UPDATE`
      const current = await tx.user.findUniqueOrThrow({ where: { id } })
      const user = await tx.user.update({
        where: { id },
        data: regenerateBoosters(
          current.boostersCount,
          current.lastClaimedHour,
          now,
        ),
      })
      return action(tx, user, now)
    },
    { maxWait: 10000, timeout: 10000 },
  )
}
