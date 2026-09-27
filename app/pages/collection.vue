<script setup lang="ts">
import { onUnmounted } from 'vue'
import { errorMessage } from '../utils/errors'
const { collection, refresh } = useCollection()
const loading = ref(true)
const error = ref<string | null>(null)
const selectedId = ref<string | null>(null)
const receivedCardId = useState<string | null>('received-card-id', () => null)
const highlightedId = ref<string | null>(null)
let scrollFrame: number | null = null
let disposed = false
function clearHighlight() {
  highlightedId.value = null
}
const dismissEvents = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const
const sortBy = ref('alphabetical')
const sortOptions = [
  { label: 'Alphabétique', value: 'alphabetical' },
  { label: 'Rareté', value: 'rarity' },
  { label: 'Possédées', value: 'owned' },
  { label: 'Quantité', value: 'quantity' },
]
const sortedCards = computed(() => {
  const quantities = new Map<string, number>()
  for (const card of collection.value?.items ?? []) {
    quantities.set(card.cardId, (quantities.get(card.cardId) ?? 0) + 1)
  }
  const ownedIds = new Set(collection.value?.items.map((card) => card.cardId))
  const holographicIds = new Set(
    collection.value?.items
      .filter((card) => card.isHolographic)
      .map((card) => card.cardId),
  )
  return [...(collection.value?.cards ?? [])].sort((a, b) => {
    if (sortBy.value === 'quantity') {
      const quantityOrder =
        (quantities.get(b.id) ?? 0) - (quantities.get(a.id) ?? 0)
      if (quantityOrder) return quantityOrder
    }
    if (sortBy.value === 'rarity') {
      const rarityOrder =
        Number(holographicIds.has(b.id)) - Number(holographicIds.has(a.id))
      if (rarityOrder) return rarityOrder
    }
    if (sortBy.value === 'owned') {
      const ownedOrder = Number(ownedIds.has(b.id)) - Number(ownedIds.has(a.id))
      if (ownedOrder) return ownedOrder
    }
    return a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' })
  })
})
const unique = computed(
  () => new Set(collection.value?.items.map((c) => c.cardId)).size,
)
function copies(id: string) {
  return collection.value?.items.filter((c) => c.cardId === id) ?? []
}
async function select(id: string) {
  if (!copies(id).length) return
  selectedId.value = id
  await nextTick()
  document.getElementById(`gift-back-${id}`)?.focus()
}
async function showFront(id: string) {
  selectedId.value = null
  await nextTick()
  document.getElementById(`card-front-${id}`)?.focus()
}
async function load() {
  loading.value = true
  error.value = null
  try {
    await refresh()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(async () => {
  for (const event of dismissEvents) {
    window.addEventListener(event, clearHighlight, {
      passive: true,
      capture: true,
    })
  }
  await load()
  if (disposed) return
  const cardId = receivedCardId.value
  receivedCardId.value = null
  if (!cardId || !copies(cardId).length) return
  highlightedId.value = cardId
  await nextTick()
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = requestAnimationFrame(() => {
      if (highlightedId.value !== cardId) return
      document.getElementById(`collection-card-${cardId}`)?.scrollIntoView({
        behavior: 'instant',
        block: 'center',
      })
    })
  })
})
onUnmounted(() => {
  disposed = true
  if (scrollFrame !== null) cancelAnimationFrame(scrollFrame)
  for (const event of dismissEvents) {
    window.removeEventListener(event, clearHighlight, true)
  }
})
</script>
<template>
  <section class="collection-page">
    <div class="page-intro">
      <p class="eyebrow">LES VISAGES DE CETTE JOURNÉE</p>
      <h1 class="hero-title">Votre collection</h1>
      <p class="intro-copy">Chaque carte, une personne à rencontrer.</p>
    </div>
    <div class="collection-sort">
      <label for="collection-sort" class="text-sm">Trier par</label>
      <USelect
        id="collection-sort"
        v-model="sortBy"
        :items="sortOptions"
        class="w-40"
      />
    </div>
    <div class="collection-summary">
      <span
        ><strong>{{ unique }}</strong> /
        {{ collection?.cards.length ?? '—' }} invités</span
      ><span>{{ collection?.items.length ?? 0 }} cartes</span>
    </div>
    <UAlert v-if="error" color="error" :description="error" /><UButton
      v-if="error"
      variant="outline"
      @click="load"
      >Réessayer</UButton
    >
    <div v-if="loading && !collection" class="cards-grid">
      <USkeleton v-for="i in 6" :key="i" class="aspect-[3/4] rounded-xl" />
    </div>
    <div v-else class="cards-grid">
      <div
        v-for="card in sortedCards"
        :id="`collection-card-${card.id}`"
        :key="card.id"
        class="collection-card"
        :class="{
          'is-flipped': selectedId === card.id,
          'is-highlighted': highlightedId === card.id,
        }"
      >
        <div class="collection-card-turn">
          <div
            class="collection-card-front"
            :inert="selectedId === card.id"
            :aria-hidden="selectedId === card.id"
          >
            <UButton
              :id="`card-front-${card.id}`"
              variant="link"
              color="neutral"
              :aria-label="`${card.name}, ${copies(card.id).length} exemplaires`"
              :disabled="!copies(card.id).length"
              class="card-button"
              @click="select(card.id)"
            >
              <GameCard
                touch-tilt
                :card="card"
                :locked="!copies(card.id).length"
                :quantity="copies(card.id).length"
                :holographic-quantity="
                  copies(card.id).filter((c) => c.isHolographic).length
                "
                :holographic="copies(card.id).some((c) => c.isHolographic)"
              />
            </UButton>
          </div>
          <div
            :id="`gift-back-${card.id}`"
            class="collection-card-back"
            :tabindex="selectedId === card.id ? 0 : -1"
            role="group"
            :aria-label="`Dos de la carte ${card.name}. Cliquez ou appuyez sur Entrée pour revenir au portrait.`"
            :inert="selectedId !== card.id"
            :aria-hidden="selectedId !== card.id"
            @click="showFront(card.id)"
            @keydown.enter.self.prevent="showFront(card.id)"
            @keydown.space.self.prevent="showFront(card.id)"
            @keydown.esc="showFront(card.id)"
          >
            <CardGiftBack
              v-if="selectedId === card.id"
              :open="true"
              :card="card"
              :items="copies(card.id)"
              @update:open="showFront(card.id)"
              @claimed="load"
            />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
