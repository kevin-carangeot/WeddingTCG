import { describe, expect, it } from 'vitest'
import { regenerateBoosters, drawBooster } from '../../server/utils/game'
const hour = 3600000
const cards = Array.from({ length: 8 }, (_, i) => ({
  id: String(i),
  name: '',
  description: '',
  imageUrl: '',
}))
describe('global booster clock', () => {
  it('regenerates at exact hour, caps at five, does not rewind', () => {
    expect(regenerateBoosters(2, 10, 10 * hour + 500)).toEqual({
      boostersCount: 2,
      lastClaimedHour: 10,
    })
    expect(regenerateBoosters(2, 10, 11 * hour)).toEqual({
      boostersCount: 3,
      lastClaimedHour: 11,
    })
    expect(regenerateBoosters(2, 10, 20 * hour)).toEqual({
      boostersCount: 5,
      lastClaimedHour: 20,
    })
    expect(regenerateBoosters(2, 10, 9 * hour)).toEqual({
      boostersCount: 2,
      lastClaimedHour: 10,
    })
  })
})
describe('draw', () => {
  it('draws three distinct identities with unlimited reuse', () => {
    const first = drawBooster(cards, () => 0)
    expect(new Set(first.map((c) => c.cardId)).size).toBe(3)
    expect(drawBooster(cards, () => 0)).toEqual(first)
    expect(cards).toHaveLength(8)
  })
  it('only last card may be holographic at a strict 25 percent threshold', () => {
    expect(drawBooster(cards, () => 0.249).map((c) => c.isHolographic)).toEqual(
      [false, false, true],
    )
    expect(drawBooster(cards, () => 0.25).map((c) => c.isHolographic)).toEqual([
      false,
      false,
      false,
    ])
  })
})
