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
const transitioning = ref(false)
const current = computed(() => props.cards[index.value])
const definition = computed(() =>
  props.definitions.find((card) => card.id === current.value?.cardId),
)
function advance() {
  if (transitioning.value) return
  if (revealedThrough.value < props.cards.length - 1) {
    transitioning.value = true
    revealedThrough.value++
    index.value = revealedThrough.value
  } else emit('close')
}
function revisit(position: number) {
  if (
    !transitioning.value &&
    position >= 0 &&
    position <= revealedThrough.value &&
    position !== index.value
  ) {
    transitioning.value = true
    index.value = position
  }
}
function nextCard() {
  if (transitioning.value || index.value >= props.cards.length - 1) return
  transitioning.value = true
  index.value++
  revealedThrough.value = Math.max(revealedThrough.value, index.value)
}
const dragX = ref(0)
const dragging = ref(false)
let suppressClick = false
function clickCard() {
  if (suppressClick) {
    suppressClick = false
    return
  }
  if (transitioning.value) return
  if (index.value === props.cards.length - 1) emit('close')
  else nextCard()
}
let gesture: { x: number; y: number; id: number } | null = null
function resetSwipe() {
  gesture = null
  dragX.value = 0
  dragging.value = false
}
function beginSwipe(event: PointerEvent) {
  if (transitioning.value || event.button !== 0 || event.isPrimary === false)
    return
  suppressClick = false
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
  suppressClick = dragging.value || Math.abs(dx) >= 8 || Math.abs(dy) >= 8
  resetSwipe()
  if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.25) {
    if (dx < 0) nextCard()
    else revisit(index.value - 1)
  }
}
</script>
<template>
  <div class="reveal-content">
    <p class="eyebrow">VOTRE PAQUET</p>
    <h2 class="serif-title">Les invités font leur apparition.</h2>
    <div
      class="reveal-card-space"
      tabindex="0"
      role="group"
      :aria-label="`Carte ${index + 1} sur ${cards.length}. Cliquez pour passer à la carte suivante ou utilisez les flèches gauche et droite pour parcourir les cartes.`"
      @click="clickCard"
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
        <Transition
          name="reveal"
          mode="out-in"
          appear
          @before-enter="transitioning = true"
          @after-enter="transitioning = false"
        >
          <div
            v-if="current && definition"
            :key="current.id"
            class="reveal-card-frame"
          >
            <GameCard :card="definition" :holographic="current.isHolographic" />
            <div
              v-if="current.isHolographic"
              class="reveal-holo-burst"
              aria-hidden="true"
            >
              <span
                v-for="spark in 12"
                :key="spark"
                class="reveal-holo-spark"
                :style="{
                  '--spark-angle': `${spark * 30}deg`,
                  '--spark-delay': `${300 + (spark % 3) * 70}ms`,
                }"
                >✦</span
              >
            </div>
          </div>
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
      :disabled="transitioning"
      :label="
        revealedThrough < cards.length - 1 ? 'Carte suivante' : 'Terminer'
      "
      @click="advance"
    />
  </div>
</template>
