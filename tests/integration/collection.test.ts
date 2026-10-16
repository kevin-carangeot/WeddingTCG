// @vitest-environment node
import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { afterAll, expect, it } from 'vitest'
import { prisma } from '../../server/utils/prisma'
import { getCollection } from '../../server/utils/collection'
const id = randomUUID()
const holoId = randomUUID()
afterAll(async () => {
  await prisma.collection.deleteMany({
    where: { userId: { in: [id, holoId] } },
  })
  await prisma.user.deleteMany({ where: { id: { in: [id, holoId] } } })
  await prisma.$disconnect()
})
it('awards the wedding photo once only when every guest has a holographic copy', async () => {
  const initial = await getCollection(holoId)
  expect(initial.cards.some((card) => card.id === 'reward-mariage-final')).toBe(
    false,
  )
  const guests = initial.cards.filter(
    (card) => card.id !== 'guest-aurore-kevin',
  )
  await prisma.collection.createMany({
    data: guests.map((card) => ({ userId: holoId, cardId: card.id })),
  })
  const ordinaryComplete = await getCollection(holoId)
  expect(
    ordinaryComplete.items.some((item) => item.cardId === 'guest-aurore-kevin'),
  ).toBe(true)
  expect(
    ordinaryComplete.cards.some((card) => card.id === 'reward-mariage-final'),
  ).toBe(false)
  await prisma.collection.createMany({
    data: guests.slice(0, -1).map((card) => ({
      userId: holoId,
      cardId: card.id,
      isHolographic: true,
    })),
  })
  expect(
    (await getCollection(holoId)).cards.some(
      (card) => card.id === 'reward-mariage-final',
    ),
  ).toBe(false)
  await prisma.collection.create({
    data: { userId: holoId, cardId: guests.at(-1)!.id, isHolographic: true },
  })
  const results = await Promise.all(
    Array.from({ length: 3 }, () => getCollection(holoId)),
  )
  for (const result of results) {
    expect(
      result.cards.find((card) => card.id === 'reward-mariage-final')?.imageUrl,
    ).toBe('/images/mariage_final.jpeg')
    expect(
      result.items.filter((item) => item.cardId === 'reward-mariage-final'),
    ).toHaveLength(1)
    expect(
      result.items.find((item) => item.cardId === 'reward-mariage-final')
        ?.isHolographic,
    ).toBe(true)
  }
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
