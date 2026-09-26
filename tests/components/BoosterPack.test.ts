import { expect, it } from 'vitest'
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
