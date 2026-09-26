<script setup lang="ts">
import type { CardDefinition } from '../../shared/types/game'
import { errorMessage } from '../utils/errors'
const { collection, refresh } = useCollection()
const loading = ref(true)
const error = ref<string | null>(null)
const selected = ref<CardDefinition | null>(null)
const giftOpen = ref(false)
const unique = computed(
  () => new Set(collection.value?.items.map((c) => c.cardId)).size,
)
function copies(id: string) {
  return collection.value?.items.filter((c) => c.cardId === id) ?? []
}
function select(card: CardDefinition) {
  if (copies(card.id).length) {
    selected.value = card
    giftOpen.value = true
  }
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
onMounted(load)
</script>
<template>
  <section class="collection-page">
    <div class="page-intro">
      <p class="eyebrow">LES VISAGES DE CETTE JOURNÉE</p>
      <h1 class="hero-title">Votre collection.</h1>
      <p class="intro-copy">Chaque carte, une personne à rencontrer.</p>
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
      <UButton
        v-for="card in collection?.cards"
        :key="card.id"
        variant="link"
        color="neutral"
        :aria-label="`${card.name}, ${copies(card.id).length} exemplaires`"
        :disabled="!copies(card.id).length"
        class="card-button"
        @click="select(card)"
        ><GameCard
          :card="card"
          :locked="!copies(card.id).length"
          :quantity="copies(card.id).length"
          :holographic="copies(card.id).some((c) => c.isHolographic)"
      /></UButton>
    </div>
    <p v-if="collection && !collection.items.length" class="empty-note">
      Votre première rencontre vous attend.<br /><UButton
        to="/"
        variant="soft"
        class="mt-4"
        >Ouvrir un booster</UButton
      >
    </p>
    <GiftModal
      v-if="selected"
      v-model:open="giftOpen"
      :card="selected"
      :items="copies(selected.id)"
      @claimed="load"
    />
  </section>
</template>
