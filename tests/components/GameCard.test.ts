import { afterEach, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import GameCard from '../../app/components/GameCard.vue'

const card = {
  id: 'roger',
  name: 'Roger',
  description: '',
  imageUrl: '/images/roger-portrait.png',
}
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function touchCard(touchTilt = true, locked = false) {
  vi.useFakeTimers()
  const click = vi.fn()
  const wrapper = mount(GameCard, {
    props: { card, holographic: true, touchTilt, locked },
    attrs: { onClick: click },
    global: { stubs: { UIcon: true } },
  })
  vi.spyOn(wrapper.element, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 200,
    height: 300,
  } as DOMRect)
  return { wrapper, click }
}
const finger = {
  pointerType: 'touch',
  pointerId: 1,
  isPrimary: true,
  button: 0,
  clientX: 100,
  clientY: 150,
}

it('tilts a held collection card, resets on release, and suppresses the resulting click', async () => {
  const { wrapper, click } = touchCard()
  await wrapper.trigger('pointerdown', finger)
  await vi.advanceTimersByTimeAsync(99)
  expect(wrapper.classes()).not.toContain('is-holo-active')
  await vi.advanceTimersByTimeAsync(1)
  await wrapper.trigger('pointermove', { ...finger, clientX: 200, clientY: 0 })
  expect(wrapper.classes()).toContain('is-holo-active')
  expect(
    (wrapper.element as HTMLElement).style.getPropertyValue('--holo-rotate-y'),
  ).toBe('15deg')
  await wrapper.trigger('pointerup', finger)
  expect(wrapper.classes()).not.toContain('is-holo-active')
  expect(
    (wrapper.element as HTMLElement).style.getPropertyValue('--holo-rotate-y'),
  ).toBe('')
  await wrapper.trigger('click')
  expect(click).not.toHaveBeenCalled()
  await wrapper.trigger('pointerdown', finger)
  await wrapper.trigger('pointerup', finger)
  await wrapper.trigger('click')
  expect(click).toHaveBeenCalledOnce()
  wrapper.unmount()
})

it('leaves brief taps and booster gestures available without activating touch tilt', async () => {
  for (const touchTilt of [true, false]) {
    const { wrapper, click } = touchCard(touchTilt)
    await wrapper.trigger('pointerdown', finger)
    if (!touchTilt) await vi.advanceTimersByTimeAsync(300)
    await wrapper.trigger('pointerup', finger)
    await wrapper.trigger('click')
    expect(wrapper.classes()).not.toContain('is-holo-active')
    expect(click).toHaveBeenCalledOnce()
    wrapper.unmount()
  }
})

it('allows immediate scrolling and cancels the hold when a swipe starts', async () => {
  const { wrapper, click } = touchCard()
  await wrapper.trigger('pointerdown', finger)
  await wrapper.trigger('pointermove', { ...finger, clientY: 180 })
  const swipe = new Event('touchmove', { bubbles: true, cancelable: true })
  wrapper.element.dispatchEvent(swipe)
  expect(swipe.defaultPrevented).toBe(false)
  await vi.advanceTimersByTimeAsync(500)
  expect(wrapper.classes()).not.toContain('is-holo-active')
  await wrapper.trigger('pointercancel', finger)
  await wrapper.trigger('click')
  expect(click).not.toHaveBeenCalled()
  wrapper.unmount()
})

it('prevents page scrolling only during an active hold and resets on cancellation', async () => {
  const { wrapper } = touchCard()
  await wrapper.trigger('pointerdown', finger)
  await vi.advanceTimersByTimeAsync(100)
  const tiltMove = new Event('touchmove', { bubbles: true, cancelable: true })
  wrapper.element.dispatchEvent(tiltMove)
  expect(tiltMove.defaultPrevented).toBe(true)
  await wrapper.trigger('pointercancel', finger)
  expect(wrapper.classes()).not.toContain('is-holo-active')
  const scrollMove = new Event('touchmove', { bubbles: true, cancelable: true })
  wrapper.element.dispatchEvent(scrollMove)
  expect(scrollMove.defaultPrevented).toBe(false)
  wrapper.unmount()
})

it('loads the optimized portrait while keeping the original URL for framing and fallback', () => {
  const wrapper = mount(GameCard, {
    props: { card },
    global: { stubs: { UIcon: true } },
  })
  expect(wrapper.get('img').attributes('srcset')).toBe(
    '/images/optimized/roger-portrait.png.webp',
  )
  expect(wrapper.get('img').attributes('src')).toBe(card.imageUrl)
  wrapper.unmount()
})

it('keeps locked portraits hidden and supports images without an optimized version', async () => {
  const wrapper = mount(GameCard, {
    props: { card, locked: true },
    global: { stubs: { UIcon: true } },
  })
  expect(wrapper.get('img').attributes('src')).toBe(
    '/images/guest-placeholder.svg',
  )
  expect(wrapper.get('img').attributes('srcset')).toBeUndefined()
  await wrapper.setProps({
    locked: false,
    card: { ...card, imageUrl: 'https://example.com/portrait.jpg' },
  })
  expect(wrapper.get('img').attributes('src')).toBe(
    'https://example.com/portrait.jpg',
  )
  expect(wrapper.get('img').attributes('srcset')).toBeUndefined()
  wrapper.unmount()
})

it('activates popup touch tilt immediately without waiting for a hold timer', async () => {
  const { wrapper } = touchCard()
  await wrapper.setProps({ touchTiltDelay: 0 })
  await wrapper.trigger('pointerdown', finger)
  expect(wrapper.classes()).toContain('is-holo-active')
  await wrapper.trigger('pointermove', { ...finger, clientX: 200, clientY: 0 })
  expect(
    (wrapper.element as HTMLElement).style.getPropertyValue('--holo-rotate-y'),
  ).toBe('15deg')
  await wrapper.trigger('pointerup', finger)
  expect(wrapper.classes()).not.toContain('is-holo-active')
  wrapper.unmount()
})

it('uses the initial touch as the neutral tilt position even away from the center', async () => {
  const { wrapper } = touchCard()
  await wrapper.setProps({ touchTiltDelay: 0 })
  const start = { ...finger, clientX: 40, clientY: 60 }
  await wrapper.trigger('pointerdown', start)
  const style = (wrapper.element as HTMLElement).style
  expect(Number.parseFloat(style.getPropertyValue('--holo-rotate-x'))).toBe(0)
  expect(Number.parseFloat(style.getPropertyValue('--holo-rotate-y'))).toBe(0)
  await wrapper.trigger('pointermove', { ...start, clientX: 80, clientY: 90 })
  expect(style.getPropertyValue('--holo-rotate-x')).toBe('-3deg')
  expect(style.getPropertyValue('--holo-rotate-y')).toBe('6deg')
  expect(style.getPropertyValue('--holo-x')).toBe('40%')
  expect(style.getPropertyValue('--holo-y')).toBe('30%')
  await wrapper.trigger('pointerup', start)
  await wrapper.trigger('pointerdown', { ...start, clientX: 160, clientY: 240 })
  expect(Number.parseFloat(style.getPropertyValue('--holo-rotate-y'))).toBe(0)
  wrapper.unmount()
})
