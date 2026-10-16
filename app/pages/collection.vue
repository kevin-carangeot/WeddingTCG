<script setup lang="ts">
import { onUnmounted } from 'vue'
import {
  COLLECTION_REWARD_ID,
  COLLECTION_REWARD_DESCRIPTION,
  COLLECTION_REWARD_NAME,
  HOLO_REWARD_ID,
  HOLO_REWARD_DESCRIPTION,
  HOLO_REWARD_NAME,
  REWARD_IDS,
} from '../../shared/collectionReward'
import { errorMessage } from '../utils/errors'
import ErrorNotice from '../components/ErrorNotice.vue'
const { collection, refresh } = useCollection()
const loading = ref(true)
const error = ref<string | null>(null)
const selectedId = ref<string | null>(null)
const modalOpen = ref(false)
const flipped = ref(false)
const celebratedInPage = new Map<string, string>()
const displayCards = computed(() =>
  (collection.value?.cards ?? [])
    .filter(
      (card) => !REWARD_IDS.includes(card.id) || copies(card.id).length > 0,
    )
    .map((card) =>
      card.id === COLLECTION_REWARD_ID
        ? {
            ...card,
            name: COLLECTION_REWARD_NAME,
            description: COLLECTION_REWARD_DESCRIPTION,
          }
        : card.id === HOLO_REWARD_ID
          ? {
              ...card,
              name: HOLO_REWARD_NAME,
              description: HOLO_REWARD_DESCRIPTION,
            }
          : card,
    ),
)
const selectedCard = computed(() =>
  displayCards.value.find((card) => card.id === selectedId.value),
)
const selectedReward = computed(
  () =>
    selectedId.value !== null &&
    REWARD_IDS.includes(selectedId.value) &&
    copies(selectedId.value).length > 0,
)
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
  return [...displayCards.value].sort((a, b) => {
    const rewardRank = (id: string) =>
      id === HOLO_REWARD_ID ? 2 : id === COLLECTION_REWARD_ID ? 1 : 0
    const rewardOrder = rewardRank(b.id) - rewardRank(a.id)
    if (rewardOrder) return rewardOrder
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
function select(id: string) {
  if (!copies(id).length) return
  selectedId.value = id
  flipped.value = false
  modalOpen.value = true
}
async function restoreCardFocus() {
  await nextTick()
  document.getElementById(`card-front-${selectedId.value}`)?.focus()
}
async function load() {
  loading.value = true
  error.value = null
  try {
    await refresh()
    if (disposed) return
    const userId = collection.value?.user.id
    const keys = [HOLO_REWARD_ID, COLLECTION_REWARD_ID].map((id) => ({
      id,
      key:
        id === COLLECTION_REWARD_ID
          ? `wedding-tcg:collection-reward:${userId}`
          : `wedding-tcg:collection-reward:${id}:${userId}`,
      marker:
        id === HOLO_REWARD_ID ? (copies(id)[0]?.id ?? 'unlocked') : 'unlocked',
    }))
    const newlyUnlocked = keys.filter(({ id, key, marker }) => {
      if (!copies(id).length || celebratedInPage.get(id) === marker)
        return false
      try {
        return localStorage.getItem(key) !== marker
      } catch {
        return true
      }
    })
    if (newlyUnlocked.length) {
      select(newlyUnlocked[0]!.id)
      for (const { id, key, marker } of newlyUnlocked) {
        celebratedInPage.set(id, marker)
        try {
          localStorage.setItem(key, marker)
        } catch {
          /* Keep the celebration for this visit. */
        }
      }
    }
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
        {{ collection?.cards.length ?? '—' }} cartes</span
      ><span>{{ collection?.items.length ?? 0 }} exemplaires</span>
    </div>
    <ErrorNotice
      v-if="error"
      :description="error"
      class="mb-6"
      retry
      :busy="loading"
      @retry="load"
    />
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
          'is-highlighted': highlightedId === card.id,
          'is-collection-reward':
            REWARD_IDS.includes(card.id) && copies(card.id).length > 0,
        }"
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
    </div>
    <UModal
      v-model:open="modalOpen"
      :title="selectedCard?.name"
      :description="
        selectedReward
          ? 'Admirez votre carte secrète.'
          : 'Admirez votre carte ou affichez son QR code pour l’offrir.'
      "
      :content="{
        onCloseAutoFocus: (event: Event) => {
          event.preventDefault()
          restoreCardFocus()
        },
      }"
      :ui="{
        content: 'collection-modal',
      }"
    >
      <template #content>
        <div class="collection-preview-body">
          <template v-if="selectedReward">
            <div class="collection-confetti" aria-hidden="true">
              <span
                v-for="i in 24"
                :key="i"
                :style="{
                  '--x': `${(i * 37) % 100}%`,
                  '--delay': `${(i % 6) * 0.12}s`,
                  '--angle': `${i * 47}deg`,
                }"
              />
            </div>
          </template>
          <UButton
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            aria-label="Fermer"
            class="collection-preview-close"
            @click="modalOpen = false"
          />
          <template v-if="selectedCard">
            <div
              class="collection-card collection-card-preview"
              :class="{
                'is-flipped': flipped,
                'is-collection-reward': selectedReward,
              }"
            >
              <div class="collection-card-turn">
                <div
                  class="collection-card-front"
                  :inert="flipped"
                  :aria-hidden="flipped"
                >
                  <GameCard
                    touch-tilt
                    :touch-tilt-delay="0"
                    :card="selectedCard"
                    :quantity="copies(selectedCard.id).length"
                    :holographic-quantity="
                      copies(selectedCard.id).filter((c) => c.isHolographic)
                        .length
                    "
                    :holographic="
                      copies(selectedCard.id).some((c) => c.isHolographic)
                    "
                  />
                </div>
                <div
                  class="collection-card-back"
                  :inert="!flipped"
                  :aria-hidden="!flipped"
                >
                  <CardGiftBack
                    v-if="modalOpen && flipped && !selectedReward"
                    :open="true"
                    :card="selectedCard"
                    :items="copies(selectedCard.id)"
                    @update:open="flipped = false"
                    @claimed="load"
                  />
                </div>
              </div>
            </div>
            <div v-if="!selectedReward" class="collection-preview-actions">
              <UButton
                :icon="flipped ? 'i-lucide-rotate-ccw' : 'i-lucide-qr-code'"
                :aria-label="
                  flipped ? 'Revenir au portrait' : 'Offrir la carte'
                "
                color="neutral"
                variant="soft"
                @click="flipped = !flipped"
                >{{
                  flipped ? 'Revenir au portrait' : 'Offrir la carte'
                }}</UButton
              >
            </div>
          </template>
        </div>
      </template>
    </UModal>
  </section>
</template>
