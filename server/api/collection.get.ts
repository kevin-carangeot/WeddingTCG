import { requireUserId } from '../utils/auth'
import { getCollection } from '../utils/collection'
export default defineEventHandler((event) =>
  getCollection(requireUserId(event)),
)
