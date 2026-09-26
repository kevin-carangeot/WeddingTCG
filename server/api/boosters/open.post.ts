import { requireUserId } from '../../utils/auth'
import { openBooster } from '../../utils/boosters'
export default defineEventHandler((event) => openBooster(requireUserId(event)))
