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
  if (revealedThrough.value < props.cards.length - 1) {
    revealedThrough.value++
    index.value = revealedThrough.value
  } else emit('close')
}
function revisit(position: number) {
  if (position >= 0 && position <= revealedThrough.value) index.value = position
}
let gesture: { x: number; y: number; id: number } | null = null
function beginSwipe(event: PointerEvent) {
  if (event.button !== 0 || event.isPrimary === false) return
  gesture = { x: event.clientX, y: event.clientY, id: event.pointerId }
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
}
function endSwipe(event: PointerEvent) {
  if (!gesture || gesture.id !== event.pointerId) return
  const dx = event.clientX - gesture.x
  const dy = event.clientY - gesture.y
  gesture = null
  if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.25) {
    revisit(index.value + (dx < 0 ? 1 : -1))
  }
}
</script>
<template>
  <div class="reveal-content">
    <p class="eyebrow">VOTRE BOOSTER</p>
    <h2 class="serif-title">Vos cartes se dévoilent.</h2>
    <div
      class="reveal-card-space"
      tabindex="0"
      role="group"
      :aria-label="`Carte ${index + 1} sur ${cards.length}. Utilisez les flèches gauche et droite pour revoir les cartes découvertes.`"
      @pointerdown="beginSwipe"
      @pointerup="endSwipe"
      @pointercancel="gesture = null"
      @keydown.left.prevent="revisit(index - 1)"
      @keydown.right.prevent="revisit(index + 1)"
    >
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
    <div class="reveal-dots" aria-hidden="true">
      <span
        v-for="(card, position) in cards"
        :key="card.id"
        class="reveal-dot"
        :class="{
          'is-current': position === index,
          'is-hidden': position > revealedThrough,
        }"
      />
    </div>
    <UButton
      size="xl"
      block
      :label="
        revealedThrough < cards.length - 1 ? 'Carte suivante' : 'Terminer'
      "
      @click="advance"
    />
  </div>
</template>
