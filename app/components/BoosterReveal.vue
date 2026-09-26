<script setup lang="ts">
import { computed, ref } from 'vue'
import type { CardDefinition, OwnedCard } from '../../shared/types/game'
const props = defineProps<{
  cards: OwnedCard[]
  definitions: CardDefinition[]
}>()
const emit = defineEmits<{ close: [] }>()
const index = ref(-1)
const current = computed(() => props.cards[index.value])
const definition = computed(() =>
  props.definitions.find((card) => card.id === current.value?.cardId),
)
function advance() {
  if (index.value < props.cards.length - 1) index.value++
  else emit('close')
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
    <p class="reveal-counter">
      {{
        index < 0
          ? 'Trois invités vous attendent'
          : `${index + 1} / ${cards.length}`
      }}
    </p>
    <UButton
      size="xl"
      block
      :label="
        index < 0
          ? 'Révéler la première carte'
          : index < cards.length - 1
            ? 'Carte suivante'
            : 'Terminer'
      "
      @click="advance"
    />
  </div>
</template>
