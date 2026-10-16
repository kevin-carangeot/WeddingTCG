// @vitest-environment node
import 'dotenv/config'
import { BOOSTER_INTERVAL } from '../../server/utils/game'
import { randomUUID } from 'node:crypto'
import { beforeAll, afterAll, expect, it } from 'vitest'
import { prisma } from '../../server/utils/prisma'
import { createGift, claimGift } from '../../server/utils/gifts'
const ids = [randomUUID(), randomUUID(), randomUUID()]
let collectionId: string
let giftId: string
beforeAll(async () => {
  const card = await prisma.card.findFirstOrThrow({ orderBy: { id: 'asc' } })
  for (const id of ids)
    await prisma.user.create({
      data: {
        id,
        lastClaimedInterval: Math.floor(Date.now() / BOOSTER_INTERVAL),
      },
    })
  collectionId = (
    await prisma.collection.create({
      data: { userId: ids[0]!, cardId: card.id },
    })
  ).id
})
afterAll(async () => {
  await prisma.gift.deleteMany({ where: { giverId: { in: ids } } })
  await prisma.collection.deleteMany({ where: { userId: { in: ids } } })
  await prisma.user.deleteMany({ where: { id: { in: ids } } })
  await prisma.$disconnect()
})
it('rejects foreign ownership and nonexistent gifts', async () => {
  await expect(createGift(ids[1]!, collectionId)).rejects.toThrow()
  await expect(claimGift(ids[1]!, randomUUID())).rejects.toThrow()
})
it('does not allow secret reward cards to be gifted', async () => {
  for (const cardId of ['guest-aurore-kevin', 'reward-mariage-final']) {
    const item = await prisma.collection.create({
      data: { userId: ids[0]!, cardId, isHolographic: true },
    })
    await expect(createGift(ids[0]!, item.id)).rejects.toThrow()
  }
})
it('reuses concurrent pending gifts and rejects self claim', async () => {
  const results = await Promise.all([
    createGift(ids[0]!, collectionId),
    createGift(ids[0]!, collectionId),
  ])
  expect(results[0].id).toBe(results[1].id)
  giftId = results[0].id
  await expect(claimGift(ids[0]!, giftId)).rejects.toThrow()
})
it('transfers to exactly one concurrent recipient; old link cannot reclaim', async () => {
  const results = await Promise.allSettled([
    claimGift(ids[1]!, giftId),
    claimGift(ids[2]!, giftId),
  ])
  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
  const owner = (
    await prisma.collection.findUniqueOrThrow({ where: { id: collectionId } })
  ).userId
  expect((await claimGift(owner, giftId)).alreadyClaimed).toBe(true)
  const nextOwner = owner === ids[1] ? ids[2]! : ids[1]!
  const next = await createGift(owner, collectionId)
  await claimGift(nextOwner, next.id)
  await expect(claimGift(owner, giftId)).rejects.toThrow()
  expect(
    (await prisma.collection.findUniqueOrThrow({ where: { id: collectionId } }))
      .userId,
  ).toBe(nextOwner)
})
