import { formatCountdown } from '../utils/countdown'
export function useCountdown() {
  const { user, offset, refresh } = useUser()
  const now = ref(Date.now())
  let timer: ReturnType<typeof setInterval> | undefined
  let refreshing = false
  let lastAttempt = 0
  async function synchronize() {
    if (refreshing || Date.now() - lastAttempt < 5000) return
    refreshing = true
    lastAttempt = Date.now()
    try {
      await refresh()
    } catch {
      /* Retry on the next tick after backoff. */
    } finally {
      refreshing = false
    }
  }
  function visible() {
    if (document.visibilityState === 'visible') void synchronize()
  }
  onMounted(() => {
    timer = setInterval(() => {
      now.value = Date.now() + offset.value
      if (user.value && now.value >= user.value.nextBoosterAt)
        void synchronize()
    }, 1000)
    document.addEventListener('visibilitychange', visible)
  })
  onUnmounted(() => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', visible)
  })
  const formatted = computed(() =>
    user.value
      ? formatCountdown(
          user.value.boostersCount,
          user.value.nextBoosterAt,
          now.value,
        )
      : '00:00:00',
  )
  return { formatted }
}
