<script setup lang="ts">
import { computed, ref } from 'vue'
import type { CardDefinition, OwnedCard } from '../../shared/types/game'
const props = defineProps<{
  cards: OwnedCard[]
  definitions: CardDefinition[]
}>()
const emit = defineEmits<{ close: [] }>()
const index = ref(0)
const revealedThrough = ref(0)
const current = computed(() => props.cards[index.value])
const definition = computed(() =>
  props.definitions.find((card) => card.id === current.value?.cardId),
)
function advance() {
  if (index.value < props.cards.length - 1) {
    index.value++
    revealedThrough.value = Math.max(revealedThrough.value, index.value)
  } else emit('close')
}
function revisit(position: number) {
  if (position <= revealedThrough.value) index.value = position
}
</script>
<template>
  <div class="reveal-content">
    <p class="eyebrow">VOTRE BOOSTER</p>
    <h2 class="serif-title">Vos cartes se dévoilent.</h2>
    <div class="reveal-card-space">
      <Transition name="reveal" mode="out-in"
        ><GameCard
          v-if="current && definition"
          :key="current.id"
          :card="definition"
          :holographic="current.isHolographic" />
        <div v-else class="card-back">
          <img src="/images/ak-monogramme.png" alt="Carte à révéler" /></div
      ></Transition>
    </div>
    <p class="reveal-counter">{{ index + 1 }} / {{ cards.length }}</p>
    <UButton
      size="xl"
      block
      :label="index < cards.length - 1 ? 'Carte suivante' : 'Terminer'"
      @click="advance"
    />
    <nav class="reveal-dots" aria-label="Cartes déjà révélées">
      <UButton
        v-for="(card, position) in cards"
        :key="card.id"
        variant="link"
        color="primary"
        class="reveal-dot"
        :class="{ 'is-current': position === index }"
        :disabled="position > revealedThrough"
        :aria-label="`Voir la carte ${position + 1}${position > revealedThrough ? ', pas encore révélée' : ''}`"
        :aria-current="position === index ? 'true' : undefined"
        @click="revisit(position)"
        ><span aria-hidden="true"
      /></UButton>
    </nav>
  </div>
</template>
