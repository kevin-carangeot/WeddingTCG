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
export function drawBooster(
  cards: CardDefinition[],
  random: () => number,
  ownedBasicIds: ReadonlySet<string> = new Set(),
) {
  const pool = cards.filter((card) => card.id !== 'guest-flo')
  if (pool.length < 3)
    throw new Error('Au moins trois invités doivent être configurés.')
  const hasAllBasicCards = pool.every((card) => ownedBasicIds.has(card.id))
  const picked = Array.from({ length: 3 }, () => {
    const index = Math.floor(random() * pool.length)
    return { cardId: pool.splice(index, 1)[0]!.id, isHolographic: false }
  })
  const shinyDropRate = hasAllBasicCards ? 0.35 : 0.25
  picked[2]!.isHolographic = random() < shinyDropRate
  if (hasAllBasicCards) picked[1]!.isHolographic = random() < shinyDropRate
  if (picked[1]!.isHolographic && !picked[2]!.isHolographic) {
    const second = picked[1]!
    picked[1] = picked[2]!
    picked[2] = second
  }
  return picked
}
