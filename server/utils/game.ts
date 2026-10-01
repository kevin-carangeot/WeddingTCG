import type { CardDefinition } from '../../shared/types/game'
export const BOOSTER_INTERVAL = 15 * 60 * 1000
export function regenerateBoosters(
  stock: number,
  lastInterval: number,
  now: number,
) {
  const currentInterval = Math.floor(now / BOOSTER_INTERVAL)
  return {
    boostersCount: Math.min(
      5,
      stock + Math.max(0, currentInterval - lastInterval),
    ),
    lastClaimedInterval: Math.max(lastInterval, currentInterval),
  }
}
export function drawBooster(cards: CardDefinition[], random: () => number) {
  const pool = cards.filter((card) => card.id !== 'guest-flo')
  if (pool.length < 3)
    throw new Error('Au moins trois invités doivent être configurés.')
  const picked = Array.from({ length: 3 }, () => {
    const index = Math.floor(random() * pool.length)
    return { cardId: pool.splice(index, 1)[0]!.id, isHolographic: false }
  })
  picked[2]!.isHolographic = random() < 0.25
  return picked
}
