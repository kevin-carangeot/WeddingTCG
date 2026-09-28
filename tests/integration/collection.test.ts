// @vitest-environment node
import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { afterAll, expect, it } from 'vitest'
import { prisma } from '../../server/utils/prisma'
import { getCollection } from '../../server/utils/collection'
const id = randomUUID()
afterAll(async () => {
  await prisma.collection.deleteMany({ where: { userId: id } })
  await prisma.user.deleteMany({ where: { id } })
  await prisma.$disconnect()
})
it('hides the secret and awards exactly one copy when all ordinary cards are collected', async () => {
  const initial = await getCollection(id)
  expect(initial.cards.some((card) => card.id === 'guest-aurore-kevin')).toBe(
    false,
  )
  expect(initial.items).toHaveLength(0)
  const last = initial.cards.at(-1)!
  await prisma.collection.createMany({
    data: initial.cards
      .slice(0, -1)
      .map((card) => ({ userId: id, cardId: card.id })),
  })
  await prisma.collection.create({
    data: { userId: id, cardId: initial.cards[0]!.id },
  })
  expect(
    (await getCollection(id)).cards.some(
      (card) => card.id === 'guest-aurore-kevin',
    ),
  ).toBe(false)
  await prisma.collection.create({ data: { userId: id, cardId: last.id } })
  const results = await Promise.all(
    Array.from({ length: 3 }, () => getCollection(id)),
  )
  for (const result of results) {
    expect(
      result.cards.find((card) => card.id === 'guest-aurore-kevin')
        ?.description,
    ).toContain('Merci de faire partie de notre histoire. ❤️')
    expect(
      result.items.filter((item) => item.cardId === 'guest-aurore-kevin'),
    ).toHaveLength(1)
    expect(
      result.items.find((item) => item.cardId === 'guest-aurore-kevin')
        ?.isHolographic,
    ).toBe(true)
  }
  await prisma.collection.deleteMany({ where: { userId: id, cardId: last.id } })
  expect(
    (await getCollection(id)).cards.some(
      (card) => card.id === 'guest-aurore-kevin',
    ),
  ).toBe(true)
})
