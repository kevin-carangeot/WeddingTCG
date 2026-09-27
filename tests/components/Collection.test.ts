import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { computed, nextTick, onMounted, ref } from 'vue'
import Collection from '../../app/pages/collection.vue'

const cards = ['Zoé', 'Émile', 'Alice', 'Béatrice'].map((name) => ({
  id: name,
  name,
  description: '',
  imageUrl: '',
}))
const collection = ref({
  cards,
  items: [
    { cardId: 'Zoé', isHolographic: false },
    { cardId: 'Zoé', isHolographic: true },
    { cardId: 'Béatrice', isHolographic: true },
    { cardId: 'Alice', isHolographic: false },
  ],
})
const receivedCardId = ref<string | null>(null)
beforeEach(() => {
  receivedCardId.value = null
  vi.stubGlobal('ref', ref)
  vi.stubGlobal('computed', computed)
  vi.stubGlobal('nextTick', nextTick)
  vi.stubGlobal('onMounted', onMounted)
  vi.stubGlobal('useState', () => receivedCardId)
  vi.stubGlobal('useCollection', () => ({
    collection,
    refresh: vi.fn().mockResolvedValue(undefined),
  }))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function mountCollection() {
  return mount(Collection, {
    attachTo: document.body,
    global: {
      stubs: {
        UButton: { template: '<button><slot /></button>' },
        USelect: {
          props: ['modelValue', 'items'],
          emits: ['update:modelValue'],
          template: `<select :value="modelValue" @change="$emit('update:modelValue', $event.target.value)">
            <option v-for="item in items" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>`,
        },
        GameCard: {
          props: ['card'],
          template: '<span data-test="card">{{ card.name }}</span>',
        },
        UModal: {
          props: ['open', 'title'],
          emits: ['update:open'],
          template: `<div v-if="open" role="dialog"><button aria-label="Fermer" @click="$emit('update:open', false)" /><slot name="body" /><slot name="content" /></div>`,
        },
        CardGiftBack: true,
        UAlert: true,
        USkeleton: true,
      },
    },
  })
}
function names(wrapper: ReturnType<typeof mountCollection>) {
  return wrapper.findAll('[data-test="card"]').map((card) => card.text())
}

it('sorts the collection alphabetically by default, using French name ordering', async () => {
  const wrapper = mountCollection()
  await flushPromises()
  expect(names(wrapper)).toEqual(['Alice', 'Béatrice', 'Émile', 'Zoé'])
  expect(collection.value.cards.map((card) => card.name)).toEqual([
    'Zoé',
    'Émile',
    'Alice',
    'Béatrice',
  ])
  wrapper.unmount()
})

it('centers the received card and keeps its highlight through automatic scrolling', async () => {
  receivedCardId.value = 'Zoé'
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0)
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView')
  const wrapper = mountCollection()
  await flushPromises()
  const card = wrapper.get('#collection-card-Zoé')
  expect(scroll).toHaveBeenCalledWith({ behavior: 'instant', block: 'center' })
  expect(scroll.mock.instances[0]).toBe(card.element)
  expect(receivedCardId.value).toBeNull()
  window.dispatchEvent(new Event('scroll'))
  await nextTick()
  expect(card.classes()).toContain('is-highlighted')
  window.dispatchEvent(new Event('wheel'))
  await nextTick()
  expect(card.classes()).not.toContain('is-highlighted')
  wrapper.unmount()
})

it('puts owned holographic cards first with alphabetical ordering in each group', async () => {
  const wrapper = mountCollection()
  await flushPromises()
  await wrapper.get('select').setValue('rarity')
  expect(names(wrapper)).toEqual(['Béatrice', 'Zoé', 'Alice', 'Émile'])
  await wrapper.get('select').setValue('alphabetical')
  expect(names(wrapper)).toEqual(['Alice', 'Béatrice', 'Émile', 'Zoé'])
  wrapper.unmount()
})

it('puts owned cards first, keeping alphabetical ordering and allowing a return to the default sort', async () => {
  const wrapper = mountCollection()
  await flushPromises()
  await wrapper.get('select').setValue('owned')
  expect(names(wrapper)).toEqual(['Alice', 'Béatrice', 'Zoé', 'Émile'])
  await wrapper.get('select').setValue('alphabetical')
  expect(names(wrapper)).toEqual(['Alice', 'Béatrice', 'Émile', 'Zoé'])
  wrapper.unmount()
})

it('opens the portrait before allowing the QR flip and resets it when reopened', async () => {
  const wrapper = mountCollection()
  await flushPromises()
  await wrapper.get('#card-front-Alice').trigger('click')
  const dialog = wrapper.get('[role="dialog"]')
  expect(dialog.text()).toContain('Alice')
  expect(dialog.find('card-gift-back-stub').exists()).toBe(false)
  await dialog.get('[aria-label="Offrir la carte"]').trigger('click')
  expect(dialog.find('card-gift-back-stub').exists()).toBe(true)
  await dialog.get('[aria-label="Revenir au portrait"]').trigger('click')
  expect(dialog.find('card-gift-back-stub').exists()).toBe(false)
  await dialog.get('[aria-label="Offrir la carte"]').trigger('click')
  await dialog.get('[aria-label="Fermer"]').trigger('click')
  expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  await wrapper.get('#card-front-Alice').trigger('click')
  expect(
    wrapper.get('[role="dialog"]').find('card-gift-back-stub').exists(),
  ).toBe(false)
  wrapper.unmount()
})
