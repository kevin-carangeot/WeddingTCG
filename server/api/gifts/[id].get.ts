import { requireUserId, validUuid } from '../../utils/auth'
import { withUser } from '../../utils/transactions'
export default defineEventHandler((event) =>
  withUser(requireUserId(event), async (tx, user) => {
    const id = validUuid(getRouterParam(event, 'id'))
    const gift = await tx.gift.findUnique({ where: { id } })
    if (!gift || gift.giverId !== user.id)
      throw createError({
        statusCode: 404,
        statusMessage: 'Ce don est introuvable.',
      })
    return { id: gift.id, status: gift.status }
  }),
)
