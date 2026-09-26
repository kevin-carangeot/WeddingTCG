import { requireUserId } from '../utils/auth'
import { withUser } from '../utils/transactions'
import { ownedCard, userState } from '../utils/dto'
export default defineEventHandler((event) =>
  withUser(requireUserId(event), async (tx, user, now) => {
    const cards = await tx.card.findMany({ orderBy: { name: 'asc' } })
    const items = await tx.collection.findMany({
      where: { userId: user.id },
      orderBy: { acquiredAt: 'desc' },
      include: {
        gifts: { where: { status: 'PENDING' }, select: { id: true } },
      },
    })
    return {
      cards,
      items: items.map((item) => ownedCard(item, item.gifts[0]?.id ?? null)),
      user: userState(user, now),
    }
  }),
)
