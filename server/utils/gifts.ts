import { createError } from 'h3'
import { withUser } from './transactions'
import { ownedCard, userState } from './dto'
import { REWARD_IDS } from '../../shared/collectionReward'
export async function createGift(userId: string, collectionId: string) {
  return withUser(userId, async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Collection" WHERE id = ${collectionId}::uuid FOR UPDATE`
    const card = await tx.collection.findUnique({ where: { id: collectionId } })
    if (!card || card.userId !== userId)
      throw createError({
        statusCode: 403,
        statusMessage: 'Cette carte ne vous appartient pas.',
      })
    if (REWARD_IDS.includes(card.cardId))
      throw createError({
        statusCode: 403,
        statusMessage: 'Cette carte secrète ne peut pas être offerte.',
      })
    const pending = await tx.gift.findFirst({
      where: { collectionId, status: 'PENDING' },
    })
    return (
      pending ?? tx.gift.create({ data: { collectionId, giverId: userId } })
    )
  })
}
export async function claimGift(userId: string, giftId: string) {
  return withUser(userId, async (tx, user, now) => {
    const initial = await tx.gift.findUnique({ where: { id: giftId } })
    if (!initial)
      throw createError({
        statusCode: 404,
        statusMessage: 'Ce don est introuvable.',
      })
    await tx.$queryRaw`SELECT id FROM "Collection" WHERE id = ${initial.collectionId}::uuid FOR UPDATE`
    const gift = await tx.gift.findUniqueOrThrow({ where: { id: giftId } })
    const card = await tx.collection.findUniqueOrThrow({
      where: { id: gift.collectionId },
    })
    if (REWARD_IDS.includes(card.cardId))
      throw createError({
        statusCode: 403,
        statusMessage: 'Cette carte secrète ne peut pas être offerte.',
      })
    if (gift.status === 'CLAIMED') {
      if (card.userId === userId)
        return {
          card: ownedCard(card),
          user: userState(user, now),
          alreadyClaimed: true,
        }
      throw createError({
        statusCode: 409,
        statusMessage: 'Ce don a déjà été récupéré.',
      })
    }
    if (gift.giverId === userId)
      throw createError({
        statusCode: 409,
        statusMessage: 'Scannez ce QR avec le téléphone d’un autre invité.',
      })
    if (card.userId !== gift.giverId)
      throw createError({
        statusCode: 409,
        statusMessage: 'Cette carte n’est plus disponible.',
      })
    const transferred = await tx.collection.update({
      where: { id: card.id },
      data: { userId },
    })
    await tx.gift.update({ where: { id: giftId }, data: { status: 'CLAIMED' } })
    return {
      card: ownedCard(transferred),
      user: userState(user, now),
      alreadyClaimed: false,
    }
  })
}
