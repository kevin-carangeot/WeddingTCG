// @vitest-environment node
import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { afterAll, expect, it } from 'vitest'
import { prisma } from '../../server/utils/prisma'
import { withUser } from '../../server/utils/transactions'
import { openBooster } from '../../server/utils/boosters'
const id = randomUUID()
const firstLoadId = randomUUID()
afterAll(async () => {
  await prisma.collection.deleteMany({ where: { userId: id } })
  await prisma.user.deleteMany({ where: { id: { in: [id, firstLoadId] } } })
  await prisma.$disconnect()
})
it('creates five boosters, serializes six openings, creates fifteen cards', async () => {
  const initial = await withUser(id, async (_tx, user) => user)
  expect(initial.boostersCount).toBe(5)
  const results = await Promise.allSettled(
    Array.from({ length: 6 }, () => openBooster(id)),
  )
  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(5)
  expect(await prisma.collection.count({ where: { userId: id } })).toBe(15)
  expect(
    (await prisma.user.findUniqueOrThrow({ where: { id } })).boostersCount,
  ).toBe(0)
  for (const result of results)
    if (result.status === 'fulfilled') {
      expect(new Set(result.value.cards.map((c) => c.cardId)).size).toBe(3)
      expect(
        result.value.cards.slice(0, 2).every((c) => !c.isHolographic),
      ).toBe(true)
    }
})
it('rolls back a decrement if card persistence fails', async () => {
  await prisma.user.update({ where: { id }, data: { boostersCount: 1 } })
  await expect(
    withUser(id, async (tx) => {
      await tx.user.update({
        where: { id },
        data: { boostersCount: { decrement: 1 } },
      })
      await tx.collection.create({
        data: { userId: id, cardId: 'missing-card' },
      })
    }),
  ).rejects.toThrow()
  expect(
    (await prisma.user.findUniqueOrThrow({ where: { id } })).boostersCount,
  ).toBe(1)
})

it('initializes an unknown identity once under concurrent first requests', async () => {
  const results = await Promise.allSettled(
    Array.from({ length: 15 }, () =>
      withUser(firstLoadId, async (_tx, user) => user),
    ),
  )
  expect(results.filter((result) => result.status === 'rejected')).toHaveLength(
    0,
  )
  expect(await prisma.user.count({ where: { id: firstLoadId } })).toBe(1)
  expect(
    (await prisma.user.findUniqueOrThrow({ where: { id: firstLoadId } }))
      .boostersCount,
  ).toBe(5)
})
