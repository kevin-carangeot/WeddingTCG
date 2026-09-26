import type { CardDefinition } from '../../shared/types/game'
export const HOUR = 3600000
export function regenerateBoosters(
  stock: number,
  lastHour: number,
  now: number,
) {
  const currentHour = Math.floor(now / HOUR)
  return {
    boostersCount: Math.min(5, stock + Math.max(0, currentHour - lastHour)),
    lastClaimedHour: Math.max(lastHour, currentHour),
  }
}
export function drawBooster(cards: CardDefinition[], random: () => number) {
  if (cards.length < 3)
    throw new Error('Au moins trois invités doivent être configurés.')
  const pool = [...cards]
  const picked = Array.from({ length: 3 }, () => {
    const index = Math.floor(random() * pool.length)
    return { cardId: pool.splice(index, 1)[0]!.id, isHolographic: false }
  })
  picked[2]!.isHolographic = random() < 0.25
  return picked
}
