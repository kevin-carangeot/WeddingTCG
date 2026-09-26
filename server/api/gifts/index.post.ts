import { requireUserId, validUuid } from '../../utils/auth'
import { createGift } from '../../utils/gifts'
export default defineEventHandler(async (event) => {
  const userId = requireUserId(event)
  const body: unknown = await readBody(event)
  const collectionId = validUuid(
    body && typeof body === 'object' && 'collectionId' in body
      ? body.collectionId
      : undefined,
  )
  const gift = await createGift(userId, collectionId)
  return { id: gift.id, status: gift.status }
})
