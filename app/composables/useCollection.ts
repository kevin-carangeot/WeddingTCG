import type { CollectionResponse } from '../../shared/types/game'
export function useCollection() {
  const collection = useState<CollectionResponse | null>(
    'collection',
    () => null,
  )
  const { api, setUser } = useUser()
  async function refresh() {
    const response = await api<CollectionResponse>('/api/collection')
    collection.value = response
    setUser(response.user)
  }
  return { collection, refresh }
}
