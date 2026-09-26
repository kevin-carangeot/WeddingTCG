import { afterEach, expect, it, vi } from 'vitest'
import { defineComponent, h, onUnmounted, ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { useGift } from '../../app/composables/useGift'
vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,test'),
  },
}))
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
it('polls every 2.5 seconds, notifies once, and stops on claim and unmount', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('ref', ref)
  vi.stubGlobal('onUnmounted', onUnmounted)
  const api = vi
    .fn()
    .mockResolvedValueOnce({ id: 'gift', status: 'PENDING' })
    .mockResolvedValueOnce({ id: 'gift', status: 'PENDING' })
    .mockResolvedValueOnce({ id: 'gift', status: 'CLAIMED' })
  vi.stubGlobal('useUser', () => ({ api }))
  const claimed = vi.fn()
  let gift!: ReturnType<typeof useGift>
  const wrapper = mount(
    defineComponent({
      setup() {
        gift = useGift(claimed)
        return () => h('div')
      },
    }),
  )
  await gift.create('card')
  expect(api).toHaveBeenCalledTimes(1)
  await vi.advanceTimersByTimeAsync(2499)
  expect(api).toHaveBeenCalledTimes(1)
  await vi.advanceTimersByTimeAsync(1)
  await flushPromises()
  expect(api).toHaveBeenCalledTimes(2)
  await vi.advanceTimersByTimeAsync(2500)
  await flushPromises()
  expect(claimed).toHaveBeenCalledOnce()
  await vi.advanceTimersByTimeAsync(10000)
  expect(api).toHaveBeenCalledTimes(3)
  api.mockResolvedValue({ id: 'gift2', status: 'PENDING' })
  await gift.create('card2')
  wrapper.unmount()
  await vi.advanceTimersByTimeAsync(10000)
  expect(api).toHaveBeenCalledTimes(4)
})
it('ignores a late gift creation result after closing the modal', async () => {
  vi.stubGlobal('ref', ref)
  vi.stubGlobal('onUnmounted', onUnmounted)
  let complete!: (value: unknown) => void
  const api = vi.fn(
    () =>
      new Promise((resolve) => {
        complete = resolve
      }),
  )
  vi.stubGlobal('useUser', () => ({ api }))
  let gift!: ReturnType<typeof useGift>
  const wrapper = mount(
    defineComponent({
      setup() {
        gift = useGift(vi.fn())
        return () => h('div')
      },
    }),
  )
  const pending = gift.create('card')
  gift.reset()
  complete({ id: 'gift', status: 'PENDING' })
  await pending
  expect(gift.qrUrl.value).toBeNull()
  expect(gift.gift.value).toBeNull()
  wrapper.unmount()
})
