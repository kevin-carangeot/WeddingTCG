import { expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import GameCard from '../../app/components/GameCard.vue'

const card = {
  id: 'roger',
  name: 'Roger',
  description: '',
  imageUrl: '/images/roger-portrait.png',
}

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
