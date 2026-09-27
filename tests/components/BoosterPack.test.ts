import { expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import BoosterPack from '../../app/components/BoosterPack.vue'
const options = {
  global: {
    stubs: {
      UButton: {
        props: ['disabled'],
        template: '<button :disabled="disabled"><slot /></button>',
      },
    },
  },
}
it('opens from its button and blocks clicks when unavailable or already opening', async () => {
  const wrapper = mount(BoosterPack, {
    ...options,
    props: { disabled: false, opening: false },
  })
  await wrapper.get('button').trigger('click')
  expect(wrapper.emitted('open')).toHaveLength(1)
  await wrapper.setProps({ disabled: true })
  await wrapper.get('button').trigger('click')
  expect(wrapper.emitted('open')).toHaveLength(1)
  await wrapper.setProps({ disabled: false, opening: true })
  await wrapper.get('button').trigger('click')
  expect(wrapper.emitted('open')).toHaveLength(1)
  wrapper.unmount()
})

it('adds a special halo only for a pack containing a holographic card and clears it afterwards', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const cancel = vi.fn()
  const animate = vi.spyOn(HTMLElement.prototype, 'animate').mockReturnValue({
    finished: Promise.resolve(),
    cancel,
  } as unknown as Animation)
  const wrapper = mount(BoosterPack, options)
  const pack = wrapper.vm as unknown as {
    animate: (holo?: boolean) => Promise<void>
    resetAnimation: () => void
  }
  try {
    await pack.animate(true)
    expect(wrapper.classes()).toContain('is-holo-opening')
    expect(wrapper.find('.pack-holo-sparks').exists()).toBe(true)
    expect(animate.mock.calls[0]?.[1]).toMatchObject({ duration: 650 })
    pack.resetAnimation()
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).not.toContain('is-holo-opening')
    expect(wrapper.find('.pack-holo-sparks').exists()).toBe(false)
    await pack.animate(false)
    expect(wrapper.classes()).not.toContain('is-holo-opening')
  } finally {
    wrapper.unmount()
    animate.mockRestore()
    vi.unstubAllGlobals()
  }
})
