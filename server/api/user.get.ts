import { requireUserId } from '../utils/auth'
import { withUser } from '../utils/transactions'
import { userState } from '../utils/dto'
export default defineEventHandler((event) =>
  withUser(requireUserId(event), async (_tx, user, now) =>
    userState(user, now),
  ),
)
