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
  user: { id: 'test-user', boostersCount: 0, serverNow: 0, nextBoosterAt: 0 },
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
  localStorage.clear()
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
          template:
            '<span data-test="card">{{ card.name }}<span>{{ card.description }}</span></span>',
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

const couple = {
  id: 'guest-aurore-kevin',
  name: 'Aurore & Kévin',
  description: 'Les mariés\nLes stars du jour',
  imageUrl: '/images/aurore-kevin.jpeg',
}
const finale = {
  id: 'reward-mariage-final',
  name: 'Le grand final',
  description: 'La photo des mariés',
  imageUrl: '/images/mariage_final.jpeg',
}

it('celebrates the holographic finale once and counts both secret cards', async () => {
  const original = collection.value
  collection.value = {
    user: original.user,
    cards: [...cards, couple, finale],
    items: [...cards, couple, finale].map((card) => ({
      cardId: card.id,
      isHolographic: true,
    })),
  }
  try {
    const wrapper = mountCollection()
    await flushPromises()
    expect(names(wrapper)[0]).toContain('Le grand final')
    expect(names(wrapper)[1]).toContain('Aurore & Kévin')
    expect(names(wrapper)[1]).not.toContain('Mariage')
    for (const sort of ['alphabetical', 'rarity', 'owned', 'quantity']) {
      await wrapper.get('select').setValue(sort)
      expect(names(wrapper)[0]).toContain('Le grand final')
      expect(names(wrapper)[1]).toContain('Aurore & Kévin')
      expect(names(wrapper)[1]).not.toContain('Mariage')
    }
    expect(wrapper.get('.collection-summary').text()).toContain('6 / 6 cartes')
    const dialog = wrapper.get('[role="dialog"]')
    expect(dialog.text()).toContain('Félicitations, tu as fini le jeu.')
    expect(dialog.text()).toContain('Tu es un sacré geek !')
    expect(dialog.text()).toContain(
      'Merci d’avoir mis autant de cœur dans cette collection que de joie dans notre mariage.',
    )
    expect(dialog.text()).toContain(
      'Merci d’avoir partagé cette magnifique journée avec nous.',
    )
    expect(dialog.text()).toContain(
      'Merci d’avoir fait briller notre histoire. ❤️',
    )
    expect(dialog.find('[aria-label="Offrir la carte"]').exists()).toBe(false)
    await dialog.get('[aria-label="Fermer"]').trigger('click')
    wrapper.unmount()
    const revisited = mountCollection()
    await flushPromises()
    expect(revisited.find('[role="dialog"]').exists()).toBe(false)
    revisited.unmount()
  } finally {
    collection.value = original
  }
})

it('celebrates the finale again when a new copy is earned after the previous one was removed', async () => {
  const original = collection.value
  collection.value = {
    user: original.user,
    cards: [...cards, couple, finale],
    items: [
      ...cards.map((card) => ({ cardId: card.id, isHolographic: true })),
      { cardId: couple.id, isHolographic: true },
      { id: 'finale-first', cardId: finale.id, isHolographic: true },
    ],
  }
  try {
    const first = mountCollection()
    await flushPromises()
    expect(first.get('[role="dialog"]').text()).toContain('Le grand final')
    expect(first.get('.collection-confetti').findAll('span')).toHaveLength(24)
    first.unmount()

    collection.value = {
      ...collection.value,
      items: collection.value.items.map((item) =>
        item.cardId === finale.id ? { ...item, id: 'finale-second' } : item,
      ),
    }
    const second = mountCollection()
    await flushPromises()
    expect(second.get('[role="dialog"]').text()).toContain('Le grand final')
    expect(second.get('.collection-confetti').findAll('span')).toHaveLength(24)
    second.unmount()
  } finally {
    collection.value = original
  }
})

it('reveals the couple reward only when every distinct card is owned, and celebrates once', async () => {
  const original = collection.value
  collection.value = {
    user: original.user,
    cards: [...cards, couple],
    items: [...cards, couple].map((card) => ({
      cardId: card.id,
      isHolographic: false,
    })),
  }
  try {
    const wrapper = mountCollection()
    await flushPromises()
    const dialog = wrapper.get('[role="dialog"]')
    expect(names(wrapper)[0]).toContain('Aurore & Kévin')
    expect(names(wrapper)[0]).not.toContain('Mariage')
    expect(dialog.text()).not.toContain('Collection complète')
    expect(dialog.find('[aria-label="Offrir la carte"]').exists()).toBe(false)
    expect(dialog.find('card-gift-back-stub').exists()).toBe(false)
    expect(dialog.text()).toContain('Aurore & Kévin')
    expect(dialog.text()).toContain('10.10.2026')
    expect(dialog.text()).toContain(
      'Bravo, tu as réuni tout le monde. Merci de faire partie de notre histoire. ❤️',
    )
    await dialog.get('[aria-label="Fermer"]').trigger('click')
    for (const sort of ['alphabetical', 'rarity', 'owned', 'quantity']) {
      await wrapper.get('select').setValue(sort)
      expect(names(wrapper)[0]).toContain('Aurore & Kévin')
      expect(names(wrapper)[0]).not.toContain('Mariage')
    }
    await wrapper.get('#card-front-guest-aurore-kevin').trigger('click')
    expect(wrapper.get('[role="dialog"]').text()).toContain(
      'Merci de faire partie de notre histoire',
    )
    wrapper.unmount()
    const revisited = mountCollection()
    await flushPromises()
    expect(revisited.find('[role="dialog"]').exists()).toBe(false)
    expect(
      revisited.get('#collection-card-guest-aurore-kevin').text(),
    ).toContain('Merci de faire partie de notre histoire')
    revisited.unmount()
  } finally {
    collection.value = original
  }
})

it('does not unlock the reward when duplicates conceal a missing card', async () => {
  const original = collection.value
  collection.value = {
    user: original.user,
    cards: [...cards, couple],
    items: [cards[0]!, cards[0]!, cards[1]!, cards[2]!, cards[2]!].map(
      (card) => ({
        cardId: card.id,
        isHolographic: false,
      }),
    ),
  }
  try {
    const wrapper = mountCollection()
    await flushPromises()
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
    expect(wrapper.find('#collection-card-guest-aurore-kevin').exists()).toBe(
      false,
    )
    expect(wrapper.text()).not.toContain(
      'Merci de faire partie de notre histoire',
    )
    wrapper.unmount()
  } finally {
    collection.value = original
  }
})

it('keeps the secret card and its slot hidden before discovery', async () => {
  const original = collection.value
  collection.value = { ...original, cards: [...cards, couple] }
  try {
    const wrapper = mountCollection()
    await flushPromises()
    expect(wrapper.find('#collection-card-guest-aurore-kevin').exists()).toBe(
      false,
    )
    expect(wrapper.get('.collection-summary').text()).toContain('3 / 5 cartes')
    wrapper.unmount()
  } finally {
    collection.value = original
  }
})
