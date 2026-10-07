import { expect, it, vi } from 'vitest'
import { Transition, nextTick } from 'vue'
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
async function finishAnimation(wrapper: ReturnType<typeof reveal>) {
  const afterEnter = wrapper.findComponent(Transition).props('onAfterEnter') as
    ((element: Element) => void) | undefined
  afterEnter?.(document.createElement('div'))
  await nextTick()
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
  await finishAnimation(wrapper)
  await wrapper.get('button').trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 2')
  expect(wrapper.get('button').text()).toContain('Terminer')
  await finishAnimation(wrapper)
  await wrapper.get('button').trigger('click')
  expect(wrapper.emitted('close')).toHaveLength(1)
  wrapper.unmount()
  vi.useRealTimers()
})
it('ignores a second advance while the next card is still appearing', async () => {
  const wrapper = reveal()
  await wrapper.get('button').trigger('click')
  await wrapper.get('button').trigger('click')
  await wrapper.get('[data-test="card"]').trigger('click')
  await wrapper
    .get('.reveal-card-space')
    .trigger('keydown', { key: 'ArrowRight' })
  await swipe(wrapper, 180, 60)
  expect(wrapper.text()).toContain('2 / 3')
  await finishAnimation(wrapper)
  await wrapper.get('button').trigger('click')
  expect(wrapper.text()).toContain('3 / 3')
  wrapper.unmount()
})

async function swipe(
  wrapper: ReturnType<typeof reveal>,
  from: number,
  to: number,
  vertical = 0,
) {
  const area = wrapper.get('.reveal-card-space')
  await area.trigger('pointerdown', {
    clientX: from,
    clientY: 100,
    pointerId: 1,
    isPrimary: true,
    button: 0,
  })
  await area.trigger('pointerup', {
    clientX: to,
    clientY: 100 + vertical,
    pointerId: 1,
    isPrimary: true,
    button: 0,
  })
}
it('advances one card per card click, including after revisiting, and closes on the last card', async () => {
  const wrapper = reveal()
  await wrapper.get('[data-test="card"]').trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 1')
  await finishAnimation(wrapper)
  await swipe(wrapper, 60, 180)
  await wrapper.get('.reveal-card-space').trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 0')
  await finishAnimation(wrapper)
  await wrapper.get('[data-test="card"]').trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 1')
  await finishAnimation(wrapper)
  await wrapper.get('[data-test="card"]').trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 2')
  await finishAnimation(wrapper)
  await wrapper.get('[data-test="card"]').trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 2')
  expect(wrapper.emitted('close')).toHaveLength(1)
  wrapper.unmount()
})
it('does not advance twice when a swipe is followed by a browser click', async () => {
  const wrapper = reveal()
  await swipe(wrapper, 180, 60)
  await wrapper.get('.reveal-card-space').trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 1')
  await swipe(wrapper, 60, 180, 200)
  await wrapper.get('.reveal-card-space').trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 1')
  wrapper.unmount()
})
it('swipes forward to reveal the next card and backward to revisit cards', async () => {
  const wrapper = reveal()
  await swipe(wrapper, 180, 60)
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 1')
  await finishAnimation(wrapper)
  await swipe(wrapper, 60, 180)
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 0')
  await finishAnimation(wrapper)
  await wrapper.get('button').trigger('click')
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 2')
  await finishAnimation(wrapper)
  await swipe(wrapper, 60, 180)
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 1')
  await finishAnimation(wrapper)
  expect(wrapper.get('button').text()).toContain('Terminer')
  await swipe(wrapper, 180, 60)
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 2')
  expect(wrapper.findAll('.reveal-dot')).toHaveLength(3)
  expect(wrapper.findAll('button')).toHaveLength(1)
  wrapper.unmount()
})
it('ignores taps and vertical swipes and allows accessible arrow key navigation', async () => {
  const wrapper = reveal()
  await wrapper.get('button').trigger('click')
  await finishAnimation(wrapper)
  await swipe(wrapper, 100, 110)
  await swipe(wrapper, 60, 180, 200)
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 1')
  await wrapper
    .get('.reveal-card-space')
    .trigger('keydown', { key: 'ArrowLeft' })
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 0')
  await finishAnimation(wrapper)
  await wrapper
    .get('.reveal-card-space')
    .trigger('keydown', { key: 'ArrowRight' })
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 1')
  await finishAnimation(wrapper)
  await wrapper
    .get('.reveal-card-space')
    .trigger('keydown', { key: 'ArrowRight' })
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 2')
  await finishAnimation(wrapper)
  await swipe(wrapper, 180, 60)
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 2')
  expect(wrapper.emitted('close')).toBeUndefined()
  wrapper.unmount()
})
it('follows a horizontal pointer movement and snaps back on cancellation or a short gesture', async () => {
  const wrapper = reveal()
  const area = wrapper.get('.reveal-card-space')
  await area.trigger('pointerdown', {
    clientX: 180,
    clientY: 100,
    pointerId: 1,
    isPrimary: true,
    button: 0,
  })
  await area.trigger('pointermove', {
    clientX: 125,
    clientY: 102,
    pointerId: 1,
    isPrimary: true,
    button: 0,
  })
  expect(wrapper.get('.reveal-card-track').attributes('style')).toContain(
    'translateX(-55px)',
  )
  expect(wrapper.get('.reveal-card-track').classes()).toContain('is-dragging')
  await area.trigger('pointercancel', { pointerId: 1 })
  expect(wrapper.get('.reveal-card-track').attributes('style')).toContain(
    'translateX(0px)',
  )
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 0')
  await area.trigger('pointerdown', {
    clientX: 180,
    clientY: 100,
    pointerId: 1,
    isPrimary: true,
    button: 0,
  })
  await area.trigger('pointermove', {
    clientX: 160,
    clientY: 100,
    pointerId: 1,
    isPrimary: true,
    button: 0,
  })
  await area.trigger('pointerup', {
    clientX: 160,
    clientY: 100,
    pointerId: 1,
    isPrimary: true,
    button: 0,
  })
  expect(wrapper.get('.reveal-card-track').attributes('style')).toContain(
    'translateX(0px)',
  )
  expect(wrapper.get('[data-test="card"]').text()).toBe('Guest 0')
  wrapper.unmount()
})

it('adds the sparkle burst only when a holographic card is revealed', async () => {
  const wrapper = reveal()
  expect(wrapper.find('.reveal-holo-burst').exists()).toBe(false)
  await wrapper.get('button').trigger('click')
  expect(wrapper.find('.reveal-holo-burst').exists()).toBe(false)
  await finishAnimation(wrapper)
  await wrapper.get('button').trigger('click')
  expect(wrapper.get('.reveal-holo-burst').attributes('aria-hidden')).toBe(
    'true',
  )
  expect(wrapper.findAll('.reveal-holo-spark')).toHaveLength(12)
  await finishAnimation(wrapper)
  await wrapper
    .get('.reveal-card-space')
    .trigger('keydown', { key: 'ArrowLeft' })
  expect(wrapper.find('.reveal-holo-burst').exists()).toBe(false)
  wrapper.unmount()
})
