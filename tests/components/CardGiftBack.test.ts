import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { defineComponent, h, onUnmounted, ref, watch } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import CardGiftBack from '../../app/components/CardGiftBack.vue'
import { useGift } from '../../app/composables/useGift'

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,test'),
  },
}))
const item = {
  id: 'owned-card',
  cardId: 'guest-roger',
  isHolographic: false,
  acquiredAt: '2026-09-26T12:00:00Z',
  pendingGiftId: null,
}
const card = {
  id: 'guest-roger',
  name: 'Roger',
  description: 'Grand-père de la mariée',
  imageUrl: '/images/guest-placeholder.svg',
}
let api: ReturnType<typeof vi.fn>
const stubs = {
  UButton: defineComponent({
    setup(_, { slots }) {
      return () => h('button', slots.default?.())
    },
  }),
  UAlert: true,
}
beforeEach(() => {
  vi.stubGlobal('ref', ref)
  vi.stubGlobal('watch', watch)
  vi.stubGlobal('onUnmounted', onUnmounted)
  vi.stubGlobal('useGift', useGift)
  vi.stubGlobal('useToast', () => ({ add: vi.fn() }))
  api = vi.fn().mockResolvedValue({ id: 'gift', status: 'PENDING' })
  vi.stubGlobal('useUser', () => ({ api }))
})
afterEach(() => vi.unstubAllGlobals())

it('shows the QR immediately when opening a card with one copy', async () => {
  const wrapper = mount(CardGiftBack, {
    props: { card, items: [item], open: true },
    global: { stubs },
  })
  await flushPromises()
  expect(
    wrapper.find('img[alt="QR code pour récupérer la carte"]').exists(),
  ).toBe(true)
  expect(wrapper.text()).not.toContain('Retour')
  expect(wrapper.text()).not.toContain('Carte classique')
  expect(wrapper.find('.card-gift-header .card-holo-star').exists()).toBe(false)
  expect(wrapper.text()).not.toContain('Carte holographique')
  expect(wrapper.text()).not.toContain('Choisissez celui')
  await wrapper.setProps({ open: false })
  await wrapper.setProps({ open: true })
  await flushPromises()
  expect(
    wrapper.find('img[alt="QR code pour récupérer la carte"]').exists(),
  ).toBe(true)
  wrapper.unmount()
})

it('offers only one choice per variant and uses the first matching copy', async () => {
  const wrapper = mount(CardGiftBack, {
    props: {
      card,
      items: [
        item,
        { ...item, id: 'second-classic' },
        { ...item, id: 'first-holo', isHolographic: true },
        { ...item, id: 'second-holo', isHolographic: true },
      ],
      open: true,
    },
    global: { stubs },
  })
  await flushPromises()
  expect(wrapper.find('img').exists()).toBe(false)
  expect(wrapper.findAll('.gift-options button')).toHaveLength(2)
  await wrapper.findAll('.gift-options button')[1]!.trigger('click')
  await flushPromises()
  expect(api).toHaveBeenCalledWith('/api/gifts', {
    method: 'POST',
    body: { collectionId: 'first-holo' },
  })
  expect(wrapper.find('.card-gift-header .card-holo-star').text()).toBe('✧')
  expect(wrapper.text()).not.toContain('Holographique')
  expect(wrapper.text()).not.toContain('Carte classique')
  expect(
    wrapper.find('img[alt="QR code pour récupérer la carte"]').exists(),
  ).toBe(true)
  wrapper.unmount()
})

it.each([false, true])(
  'automatically uses the first copy when all copies have holographic=%s',
  async (isHolographic) => {
    const wrapper = mount(CardGiftBack, {
      props: {
        card,
        items: [
          { ...item, isHolographic },
          { ...item, id: 'second-copy', isHolographic },
        ],
        open: true,
      },
      global: { stubs },
    })
    await flushPromises()
    expect(
      wrapper.find('img[alt="QR code pour récupérer la carte"]').exists(),
    ).toBe(true)
    expect(wrapper.findAll('.gift-options button')).toHaveLength(0)
    expect(api).toHaveBeenCalledWith('/api/gifts', {
      method: 'POST',
      body: { collectionId: item.id },
    })
    expect(wrapper.find('.card-gift-header .card-holo-star').exists()).toBe(
      isHolographic,
    )
    expect(wrapper.text()).not.toContain('Carte classique')
    expect(wrapper.text()).not.toContain('Carte holographique')
    wrapper.unmount()
  },
)
