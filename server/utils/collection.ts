import { withUser } from './transactions'
import { ownedCard, userState } from './dto'
import {
  COLLECTION_REWARD_ID,
  COLLECTION_REWARD_DESCRIPTION,
  COLLECTION_REWARD_NAME,
  HOLO_REWARD_ID,
  HOLO_REWARD_NAME,
  HOLO_REWARD_DESCRIPTION,
  REWARD_IDS,
} from '../../shared/collectionReward'

export async function getCollection(id: string) {
  return withUser(id, async (tx, user, now) => {
    const cards = await tx.card.findMany({ orderBy: { name: 'asc' } })
    const items = await tx.collection.findMany({
      where: { userId: user.id },
      orderBy: { acquiredAt: 'desc' },
      include: {
        gifts: { where: { status: 'PENDING' }, select: { id: true } },
      },
    })
    const ownedIds = new Set(items.map((item) => item.cardId))
    const ordinaryCards = cards.filter((card) => !REWARD_IDS.includes(card.id))
    const reward = cards.find((card) => card.id === COLLECTION_REWARD_ID)
    if (
      reward &&
      !ownedIds.has(COLLECTION_REWARD_ID) &&
      ordinaryCards.length > 0 &&
      ordinaryCards.every((card) => ownedIds.has(card.id))
    ) {
      const item = await tx.collection.create({
        data: {
          userId: user.id,
          cardId: COLLECTION_REWARD_ID,
          isHolographic: true,
        },
      })
      items.unshift({ ...item, gifts: [] })
      ownedIds.add(COLLECTION_REWARD_ID)
    }
    const holoReward = cards.find((card) => card.id === HOLO_REWARD_ID)
    const holoIds = new Set(
      items.filter((item) => item.isHolographic).map((item) => item.cardId),
    )
    if (
      holoReward &&
      !ownedIds.has(HOLO_REWARD_ID) &&
      ordinaryCards.length > 0 &&
      ordinaryCards.every((card) => holoIds.has(card.id))
    ) {
      const item = await tx.collection.create({
        data: { userId: user.id, cardId: HOLO_REWARD_ID, isHolographic: true },
      })
      items.unshift({ ...item, gifts: [] })
      ownedIds.add(HOLO_REWARD_ID)
    }
    const classicRewards = items.filter(
      (item) => item.cardId === COLLECTION_REWARD_ID && !item.isHolographic,
    )
    if (classicRewards.length) {
      await tx.collection.updateMany({
        where: {
          userId: user.id,
          cardId: COLLECTION_REWARD_ID,
          isHolographic: false,
        },
        data: { isHolographic: true },
      })
      for (const item of classicRewards) item.isHolographic = true
    }
    const classicHoloRewards = items.filter(
      (item) => item.cardId === HOLO_REWARD_ID && !item.isHolographic,
    )
    if (classicHoloRewards.length) {
      await tx.collection.updateMany({
        where: {
          userId: user.id,
          cardId: HOLO_REWARD_ID,
          isHolographic: false,
        },
        data: { isHolographic: true },
      })
      for (const item of classicHoloRewards) item.isHolographic = true
    }
    return {
      cards: cards
        .filter(
          (card) => !REWARD_IDS.includes(card.id) || ownedIds.has(card.id),
        )
        .map((card) =>
          card.id === COLLECTION_REWARD_ID
            ? {
                ...card,
                name: COLLECTION_REWARD_NAME,
                description: COLLECTION_REWARD_DESCRIPTION,
              }
            : card.id === HOLO_REWARD_ID
              ? {
                  ...card,
                  name: HOLO_REWARD_NAME,
                  description: HOLO_REWARD_DESCRIPTION,
                }
              : card,
        ),
      items: items.map((item) => ownedCard(item, item.gifts[0]?.id ?? null)),
      user: userState(user, now),
    }
  })
}
