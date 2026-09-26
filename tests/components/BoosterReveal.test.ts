import { expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import BoosterReveal from '../../app/components/BoosterReveal.vue'
const cards = [0, 1, 2].map((i) => ({
  id: String(i),
  cardId: String(i),
  isHolographic: i === 2,
  acquiredAt: '',
  pendingGiftId: null,
}))
function reveal() {
  return mount(BoosterReveal, {
    props: {
      cards,
      definitions: cards.map((c) => ({
        id: c.id,
        name: `Guest ${c.id}`,
        description: '',
        imageUrl: '',
      })),
    },
    global: {
      stubs: {
        UButton: {
          props: ['label', 'disabled'],
          template: '<button :disabled="disabled">{{ label }}<slot /></button>',
        },
        GameCard: {
          props: ['card'],
          template: '<div data-test="card">{{ card.name }}</div>',
        },
      },
    },
  })
}
it('shows the first card immediately, then advances only on click in API order', async () => {
  vi.useFakeTimers()
  const wrapper = reveal()
  expect(wrapper.text()).toContain('1 / 3')
  expect(wrapper.text()).not.toContain('Révéler la première carte')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 0')
  await vi.advanceTimersByTimeAsync(10000)
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 0')
  await wrapper.get('button').trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 1')
  await wrapper.get('button').trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 2')
  expect(wrapper.get('button').text()).toContain('Terminer')
  await wrapper.get('button').trigger('click')
  expect(wrapper.emitted('close')).toHaveLength(1)
  wrapper.unmount()
  vi.useRealTimers()
})

it('allows revisiting revealed cards through dots without revealing future cards', async () => {
  const wrapper = reveal()
  const dots = () => wrapper.findAll('.reveal-dot')
  expect(dots()).toHaveLength(3)
  expect(dots()[1]!.attributes('disabled')).toBeDefined()
  expect(dots()[2]!.attributes('disabled')).toBeDefined()
  await dots()[2]!.trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 0')
  await wrapper.get('button').trigger('click')
  await dots()[0]!.trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 0')
  expect(dots()[0]!.attributes('aria-current')).toBe('true')
  await dots()[1]!.trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 1')
  expect(dots()[2]!.attributes('disabled')).toBeDefined()
  await wrapper.get('button').trigger('click')
  await dots()[0]!.trigger('click')
  await dots()[2]!.trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 2')
  expect(wrapper.get('button').text()).toContain('Terminer')
  wrapper.unmount()
})
