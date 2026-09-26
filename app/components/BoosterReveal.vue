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
function nextCard() {
  if (index.value >= props.cards.length - 1) return
  index.value++
  revealedThrough.value = Math.max(revealedThrough.value, index.value)
}
const dragX = ref(0)
const dragging = ref(false)
let gesture: { x: number; y: number; id: number } | null = null
function resetSwipe() {
  gesture = null
  dragX.value = 0
  dragging.value = false
}
function beginSwipe(event: PointerEvent) {
  if (event.button !== 0 || event.isPrimary === false) return
  resetSwipe()
  gesture = { x: event.clientX, y: event.clientY, id: event.pointerId }
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
}
function moveSwipe(event: PointerEvent) {
  if (!gesture || gesture.id !== event.pointerId) return
  const dx = event.clientX - gesture.x
  const dy = event.clientY - gesture.y
  if (
    !dragging.value &&
    (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy) * 1.25)
  )
    return
  dragging.value = true
  const atEdge =
    (dx > 0 && index.value === 0) ||
    (dx < 0 && index.value === props.cards.length - 1)
  dragX.value = Math.max(-180, Math.min(180, dx * (atEdge ? 0.25 : 1)))
}
function endSwipe(event: PointerEvent) {
  if (!gesture || gesture.id !== event.pointerId) return
  const dx = event.clientX - gesture.x
  const dy = event.clientY - gesture.y
  resetSwipe()
  if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.25) {
    if (dx < 0) nextCard()
    else revisit(index.value - 1)
  }
}
</script>
<template>
  <div class="reveal-content">
    <p class="eyebrow">VOTRE BOOSTER</p>
    <h2 class="serif-title">Les invités font leur apparition.</h2>
    <div
      class="reveal-card-space"
      tabindex="0"
      role="group"
      :aria-label="`Carte ${index + 1} sur ${cards.length}. Utilisez les flèches gauche et droite pour parcourir les cartes.`"
      @pointerdown="beginSwipe"
      @pointermove="moveSwipe"
      @pointerup="endSwipe"
      @pointercancel="resetSwipe"
      @keydown.left.prevent="revisit(index - 1)"
      @keydown.right.prevent="nextCard"
    >
      <div
        class="reveal-card-track"
        :class="{ 'is-dragging': dragging }"
        :style="{
          transform: `translateX(${dragX}px) rotate(${dragX * 0.025}deg)`,
        }"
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
