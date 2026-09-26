import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { onBeforeUnmount, ref } from 'vue'
import Scan from '../../app/pages/scan.vue'
const camera = vi.hoisted(() => ({
  start: vi.fn(),
  stop: vi.fn(),
  scanning: false,
}))
vi.mock('html5-qrcode', () => ({
  Html5Qrcode: class {
    start = camera.start
    stop = camera.stop
    get isScanning() {
      return camera.scanning
    }
  },
}))
beforeEach(() => {
  vi.stubGlobal('ref', ref)
  vi.stubGlobal('onBeforeUnmount', onBeforeUnmount)
  vi.stubGlobal('navigateTo', vi.fn())
  camera.scanning = false
  camera.start.mockReset()
  camera.stop.mockReset()
  camera.stop.mockResolvedValue(undefined)
})
afterEach(() => vi.unstubAllGlobals())
const options = {
  global: {
    stubs: {
      UButton: { template: '<button><slot /></button>' },
      UAlert: { props: ['description'], template: '<p>{{ description }}</p>' },
      UIcon: true,
    },
  },
}
it('shows a useful error when camera permission is denied', async () => {
  camera.start.mockRejectedValue(new Error('NotAllowedError'))
  const wrapper = mount(Scan, options)
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(wrapper.text()).toContain('La caméra est inaccessible')
  wrapper.unmount()
})
it('stops a camera whose permission resolves after leaving the page', async () => {
  let allow!: () => void
  camera.start.mockImplementation(
    () =>
      new Promise<void>((resolve) => {
        allow = () => {
          camera.scanning = true
          resolve()
        }
      }),
  )
  const wrapper = mount(Scan, options)
  await wrapper.get('button').trigger('click')
  await flushPromises()
  wrapper.unmount()
  allow()
  await flushPromises()
  expect(camera.stop).toHaveBeenCalledOnce()
})
