import type { Collection, User } from '../../app/generated/prisma/client'
import type { OwnedCard, UserState } from '../../shared/types/game'
import { HOUR } from './game'
export function userState(user: User, now: number): UserState {
  return {
    id: user.id,
    boostersCount: user.boostersCount,
    serverNow: now,
    nextBoosterAt: (Math.floor(now / HOUR) + 1) * HOUR,
  }
}
export function ownedCard(
  card: Collection,
  pendingGiftId: string | null = null,
): OwnedCard {
  return {
    id: card.id,
    cardId: card.cardId,
    isHolographic: card.isHolographic,
    acquiredAt: card.acquiredAt.toISOString(),
    pendingGiftId,
  }
}
