// @vitest-environment node
import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { afterAll, expect, it } from 'vitest'
import { prisma } from '../../server/utils/prisma'

afterAll(() => prisma.$disconnect())

it('deletes owned copies and related gifts, preserving other users and card definitions', async () => {
  const rollback = new Error('rollback test data')
  await expect(
    prisma.$transaction(async (tx) => {
      const owner = randomUUID()
      const other = randomUUID()
      await tx.user.createMany({
        data: [owner, other].map((id) => ({ id, lastClaimedInterval: 0 })),
      })
      const card = await tx.card.findFirstOrThrow()
      const owned = await tx.collection.create({
        data: { userId: owner, cardId: card.id },
      })
      const transferred = await tx.collection.create({
        data: { userId: other, cardId: card.id },
      })
      const incoming = await tx.gift.create({
        data: { giverId: other, collectionId: owned.id },
      })
      const outgoing = await tx.gift.create({
        data: {
          giverId: owner,
          collectionId: transferred.id,
          status: 'CLAIMED',
        },
      })
      await tx.user.delete({ where: { id: owner } })
      expect(
        await tx.collection.findUnique({ where: { id: owned.id } }),
      ).toBeNull()
      expect(
        await tx.gift.count({
          where: { id: { in: [incoming.id, outgoing.id] } },
        }),
      ).toBe(0)
      expect(await tx.user.findUnique({ where: { id: other } })).not.toBeNull()
      expect(
        await tx.collection.findUnique({ where: { id: transferred.id } }),
      ).not.toBeNull()
      expect(
        await tx.card.findUnique({ where: { id: card.id } }),
      ).not.toBeNull()
      throw rollback
    }),
  ).rejects.toBe(rollback)
})
