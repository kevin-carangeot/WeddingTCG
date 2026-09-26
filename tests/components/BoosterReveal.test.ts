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
it('shows the first card immediately, then advances only on click in API order', async () => {
  vi.useFakeTimers()
  const wrapper = mount(BoosterReveal, {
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
          props: ['label'],
          template: '<button>{{ label }}<slot /></button>',
        },
        GameCard: {
          props: ['card'],
          template: '<div data-test="card">{{ card.name }}</div>',
        },
      },
    },
  })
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
