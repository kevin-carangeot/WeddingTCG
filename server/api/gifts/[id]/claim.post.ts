import { requireUserId, validUuid } from '../../../utils/auth'
import { claimGift } from '../../../utils/gifts'
export default defineEventHandler((event) =>
  claimGift(requireUserId(event), validUuid(getRouterParam(event, 'id'))),
)
