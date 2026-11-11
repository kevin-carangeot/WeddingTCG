import { REWARD_IDS } from '../../shared/collectionReward'
import { randomInt } from 'node:crypto'
import { createError } from 'h3'
import { withUser } from './transactions'
import { drawBooster } from './game'
import { ownedCard, userState } from './dto'
export async function openBooster(id: string) {
  return withUser(id, async (tx, user, now) => {
    if (user.boostersCount < 1)
      throw createError({
        statusCode: 409,
        statusMessage: 'Aucun paquet disponible pour le moment.',
      })
    const definitions = await tx.card.findMany({
      where: { id: { notIn: REWARD_IDS } },
      orderBy: { id: 'asc' },
    })
    if (definitions.length < 3)
      throw createError({
        statusCode: 503,
        statusMessage: 'Le jeu est en cours de préparation.',
      })
    const basicCards = await tx.collection.findMany({
      where: { userId: id, isHolographic: false },
      distinct: ['cardId'],
      select: { cardId: true },
    })
    const ownedBasicIds = new Set(basicCards.map((card) => card.cardId))
    const drawn = drawBooster(
      definitions,
      () => randomInt(0, 2 ** 32) / 2 ** 32,
      ownedBasicIds,
    )
    const updated = await tx.user.update({
      where: { id },
      data: { boostersCount: { decrement: 1 } },
    })
    const cards = []
    for (const card of drawn)
      cards.push(
        ownedCard(
          await tx.collection.create({ data: { userId: id, ...card } }),
        ),
      )
    return { cards, user: userState(updated, now) }
  })
}
