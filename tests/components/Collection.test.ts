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
beforeEach(() => {
  vi.stubGlobal('ref', ref)
  vi.stubGlobal('computed', computed)
  vi.stubGlobal('nextTick', nextTick)
  vi.stubGlobal('onMounted', onMounted)
  vi.stubGlobal('useCollection', () => ({
    collection,
    refresh: vi.fn().mockResolvedValue(undefined),
  }))
})
afterEach(() => vi.unstubAllGlobals())

function mountCollection() {
  return mount(Collection, {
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
