import { describe, expect, it } from 'vitest'
import { regenerateBoosters, drawBooster } from '../../server/utils/game'
import { userState } from '../../server/utils/dto'
const interval = 15 * 60 * 1000
const cards = Array.from({ length: 8 }, (_, i) => ({
  id: String(i),
  name: '',
  description: '',
  imageUrl: '',
}))
describe('global booster clock', () => {
  it('announces the next quarter hour before and at a recharge boundary', () => {
    const user = {
      id: 'player',
      createdAt: new Date(0),
      boostersCount: 2,
      lastClaimedInterval: 10,
    }
    expect(userState(user, 9899999).nextBoosterAt).toBe(9900000)
    expect(userState(user, 9900000).nextBoosterAt).toBe(10800000)
  })
  it('regenerates at exact quarter hour, caps at five, does not rewind', () => {
    expect(regenerateBoosters(2, 10, 10 * interval + interval - 1)).toEqual({
      boostersCount: 2,
      lastClaimedInterval: 10,
    })
    expect(regenerateBoosters(2, 10, 11 * interval)).toEqual({
      boostersCount: 3,
      lastClaimedInterval: 11,
    })
    expect(regenerateBoosters(2, 10, 20 * interval)).toEqual({
      boostersCount: 5,
      lastClaimedInterval: 20,
    })
    expect(regenerateBoosters(2, 10, 9 * interval)).toEqual({
      boostersCount: 2,
      lastClaimedInterval: 10,
    })
  })
})
describe('draw', () => {
  it('never draws a retired guest even if the database still contains it', () => {
    const legacyCards = [
      { id: 'guest-flo', name: 'Flo', description: '', imageUrl: '' },
      ...cards.slice(0, 3),
    ]
    expect(
      drawBooster(legacyCards, () => 0).map((card) => card.cardId),
    ).toEqual(['0', '1', '2'])
  })
  it('draws three distinct identities with unlimited reuse', () => {
    const first = drawBooster(cards, () => 0)
    expect(new Set(first.map((c) => c.cardId)).size).toBe(3)
    expect(drawBooster(cards, () => 0)).toEqual(first)
    expect(cards).toHaveLength(8)
  })
  it.each([
    [0.349, 0.349, [false, true, true]],
    [0.349, 0.35, [false, false, true]],
    [0.35, 0.349, [false, false, true]],
    [0.35, 0.35, [false, false, false]],
  ])(
    'rolls each shiny slot independently (%s, %s)',
    (last, second, expected) => {
      const ownedBasicIds = new Set(cards.map((card) => card.id))
      const rolls = [0, 0, 0, last, second]
      expect(
        drawBooster(cards, () => rolls.shift()!, ownedBasicIds).map(
          (c) => c.isHolographic,
        ),
      ).toEqual(expected)
    },
  )
  it('moves a lone second-slot shiny to the last reveal without changing its identity', () => {
    const ownedBasicIds = new Set(cards.map((card) => card.id))
    const rolls = [0, 0, 0, 0.35, 0.349]
    expect(drawBooster(cards, () => rolls.shift()!, ownedBasicIds)).toEqual([
      { cardId: '0', isHolographic: false },
      { cardId: '2', isHolographic: false },
      { cardId: '1', isHolographic: true },
    ])
  })
  it('keeps one shiny slot when a basic card is missing', () => {
    const ownedBasicIds = new Set(cards.slice(1).map((card) => card.id))
    expect(
      drawBooster(cards, () => 0, ownedBasicIds).map((c) => c.isHolographic),
    ).toEqual([false, false, true])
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
