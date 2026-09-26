export interface UserState {
  id: string
  boostersCount: number
  serverNow: number
  nextBoosterAt: number
}
export interface CardDefinition {
  id: string
  name: string
  description: string
  imageUrl: string
}
export interface OwnedCard {
  id: string
  cardId: string
  isHolographic: boolean
  acquiredAt: string
  pendingGiftId: string | null
}
export interface CollectionResponse {
  cards: CardDefinition[]
  items: OwnedCard[]
  user: UserState
}
export interface BoosterResponse {
  cards: OwnedCard[]
  user: UserState
}
export interface GiftState {
  id: string
  status: 'PENDING' | 'CLAIMED'
}
