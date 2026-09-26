import type { UserState } from '../../shared/types/game'
export function useUser() {
  const identity = useState<string | null>('identity', () => null)
  const user = useState<UserState | null>('user', () => null)
  const offset = useState<number>('server-offset', () => 0)
  const identityError = useState<string | null>('identity-error', () => null)
  function setUser(value: UserState) {
    user.value = value
    offset.value = value.serverNow - Date.now()
  }
  async function api<T>(
    path: string,
    options: { method?: 'GET' | 'POST'; body?: Record<string, unknown> } = {},
  ): Promise<T> {
    if (!identity.value)
      throw new Error(identityError.value ?? 'Identité indisponible.')
    return (await $fetch<T>(path, {
      ...options,
      headers: { 'X-User-Id': identity.value },
      retry: 0,
    })) as T
  }
  async function refresh() {
    setUser(await api<UserState>('/api/user'))
  }
  return {
    user,
    ready: computed(() => !!identity.value),
    identityError,
    offset,
    api,
    refresh,
    setUser,
  }
}
