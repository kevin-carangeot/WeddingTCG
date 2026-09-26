import type { Prisma, User } from '../../app/generated/prisma/client'
import { prisma } from './prisma'
import { BOOSTER_INTERVAL, regenerateBoosters } from './game'
export async function withUser<T>(
  id: string,
  action: (tx: Prisma.TransactionClient, user: User, now: number) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(
    async (tx) => {
      await tx.user.createMany({
        data: {
          id,
          lastClaimedInterval: Math.floor(Date.now() / BOOSTER_INTERVAL),
          boostersCount: 5,
        },
        skipDuplicates: true,
      })
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id}::uuid FOR UPDATE`
      const now = Date.now()
      const current = await tx.user.findUniqueOrThrow({ where: { id } })
      const user = await tx.user.update({
        where: { id },
        data: regenerateBoosters(
          current.boostersCount,
          current.lastClaimedInterval,
          now,
        ),
      })
      return action(tx, user, now)
    },
    { maxWait: 10000, timeout: 10000 },
  )
}
