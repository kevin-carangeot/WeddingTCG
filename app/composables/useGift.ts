import QRCode from 'qrcode'
import type { GiftState } from '../../shared/types/game'
import { errorMessage } from '../utils/errors'
export function useGift(onClaimed: () => void) {
  const { api } = useUser()
  const gift = ref<GiftState | null>(null)
  const qrUrl = ref<string | null>(null)
  const error = ref<string | null>(null)
  let timer: ReturnType<typeof setTimeout> | undefined
  let generation = 0
  function stopPolling() {
    generation++
    clearTimeout(timer)
  }
  function startPolling() {
    stopPolling()
    const current = generation
    async function poll() {
      if (current !== generation || !gift.value) return
      try {
        const result = await api<GiftState>(`/api/gifts/${gift.value.id}`)
        if (current !== generation) return
        gift.value = result
        error.value = null
        if (result.status === 'CLAIMED') {
          stopPolling()
          onClaimed()
          return
        }
      } catch (e) {
        if (current === generation) error.value = errorMessage(e)
      }
      if (current === generation) timer = setTimeout(poll, 2500)
    }
    timer = setTimeout(poll, 2500)
  }
  async function create(collectionId: string) {
    stopPolling()
    error.value = null
    qrUrl.value = null
    const current = generation
    const result = await api<GiftState>('/api/gifts', {
      method: 'POST',
      body: { collectionId },
    })
    const qr = await QRCode.toDataURL(
      `${window.location.origin}/claim?token=${result.id}`,
      { width: 320, margin: 2, errorCorrectionLevel: 'M' },
    )
    if (current !== generation) return
    gift.value = result
    qrUrl.value = qr
    startPolling()
  }
  function reset() {
    stopPolling()
    gift.value = null
    qrUrl.value = null
    error.value = null
  }
  onUnmounted(stopPolling)
  return { gift, qrUrl, error, create, startPolling, stopPolling, reset }
}
