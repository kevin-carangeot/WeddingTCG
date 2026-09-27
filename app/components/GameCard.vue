<script setup lang="ts">
import { computed, onUnmounted } from 'vue'
import type { CardDefinition } from '../../shared/types/game'
import cardImages from '../assets/card-images.json'
const optimizedImages: Record<string, string> = cardImages
const props = defineProps<{
  card: CardDefinition
  holographic?: boolean
  locked?: boolean
  quantity?: number
  holographicQuantity?: number
  touchTilt?: boolean
  touchTiltDelay?: number
}>()
const status = computed(() => props.card.description.split('\n')[0])
const classicQuantity = computed(
  () => (props.quantity ?? 0) - (props.holographicQuantity ?? 0),
)
const detail = computed(() =>
  props.card.description.split('\n').slice(1).join('\n'),
)
let holdTimer: ReturnType<typeof setTimeout> | null = null
let gesture: {
  id: number
  card: HTMLElement
  bounds: DOMRect
  x: number
  y: number
  startX: number
  startY: number
  active: boolean
} | null = null
let suppressClick = false

function beginTouch(event: PointerEvent) {
  suppressClick = false
  if (
    !props.touchTilt ||
    !props.holographic ||
    props.locked ||
    event.pointerType !== 'touch' ||
    event.isPrimary === false ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return
  const card = event.currentTarget as HTMLElement
  gesture = {
    id: event.pointerId,
    card,
    bounds: card.getBoundingClientRect(),
    x: event.clientX,
    y: event.clientY,
    startX: event.clientX,
    startY: event.clientY,
    active: false,
  }
  card.setPointerCapture?.(event.pointerId)
  const activateTilt = () => {
    holdTimer = null
    if (!gesture) return
    gesture.active = true
    suppressClick = true
    updateReflection(gesture.card, gesture.bounds, gesture.x, gesture.y)
  }
  const delay = props.touchTiltDelay ?? 100
  if (delay === 0) activateTilt()
  else holdTimer = setTimeout(activateTilt, delay)
}

function endTouch(event: PointerEvent) {
  if (!gesture || gesture.id !== event.pointerId) return
  if (holdTimer !== null) clearTimeout(holdTimer)
  holdTimer = null
  const card = gesture.card
  gesture = null
  clearReflection(card)
  if (card.hasPointerCapture?.(event.pointerId))
    card.releasePointerCapture(event.pointerId)
}

function handleClick(event: MouseEvent) {
  if (!suppressClick) return
  suppressClick = false
  event.preventDefault()
  event.stopImmediatePropagation()
}
function preventHeldScroll(event: TouchEvent) {
  if (gesture?.active && event.cancelable) event.preventDefault()
}
onUnmounted(() => {
  if (holdTimer !== null) clearTimeout(holdTimer)
  gesture = null
})

function moveReflection(event: PointerEvent) {
  if (event.pointerType === 'touch') {
    if (!gesture || gesture.id !== event.pointerId) return
    if (
      Math.hypot(
        event.clientX - gesture.startX,
        event.clientY - gesture.startY,
      ) > 8
    ) {
      suppressClick = true
      if (!gesture.active && holdTimer !== null) {
        clearTimeout(holdTimer)
        holdTimer = null
      }
    }
    gesture.x = event.clientX
    gesture.y = event.clientY
    if (gesture.active)
      updateReflection(gesture.card, gesture.bounds, gesture.x, gesture.y)
    return
  }
  if (
    !props.holographic ||
    props.locked ||
    event.pointerType === 'touch' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return

  const card = event.currentTarget as HTMLElement
  const bounds = card.getBoundingClientRect()
  updateReflection(card, bounds, event.clientX, event.clientY)
}

function updateReflection(
  card: HTMLElement,
  bounds: DOMRect,
  clientX: number,
  clientY: number,
) {
  if (!bounds.width || !bounds.height) return
  const x = Math.max(0, Math.min(1, (clientX - bounds.left) / bounds.width))
  const y = Math.max(0, Math.min(1, (clientY - bounds.top) / bounds.height))
  card.style.setProperty('--holo-x', `${x * 100}%`)
  card.style.setProperty('--holo-y', `${y * 100}%`)
  card.style.setProperty('--holo-shift-x', `${25 + x * 50}%`)
  card.style.setProperty('--holo-shift-y', `${25 + y * 50}%`)
  const rotationRange = props.touchTilt ? 30 : 10
  const tiltX = gesture?.active
    ? Math.max(-0.5, Math.min(0.5, (clientX - gesture.startX) / bounds.width))
    : x - 0.5
  const tiltY = gesture?.active
    ? Math.max(-0.5, Math.min(0.5, (clientY - gesture.startY) / bounds.height))
    : y - 0.5
  card.style.setProperty('--holo-rotate-x', `${-tiltY * rotationRange}deg`)
  card.style.setProperty('--holo-rotate-y', `${tiltX * rotationRange}deg`)
  card.classList.add('is-holo-active')
}

function resetReflection(event: PointerEvent) {
  if (gesture) return
  clearReflection(event.currentTarget as HTMLElement)
}
function clearReflection(card: HTMLElement) {
  card.classList.remove('is-holo-active')
  for (const property of [
    '--holo-x',
    '--holo-y',
    '--holo-shift-x',
    '--holo-shift-y',
    '--holo-rotate-x',
    '--holo-rotate-y',
  ])
    card.style.removeProperty(property)
}
</script>
<template>
  <article
    class="game-card"
    :class="{
      holographic: holographic && !locked,
      locked,
      'touch-tilt': touchTilt && holographic && !locked,
    }"
    @pointerdown="beginTouch"
    @touchmove="preventHeldScroll"
    @pointermove="moveReflection"
    @pointerleave="resetReflection"
    @pointerup="endTouch"
    @pointercancel="endTouch"
    @lostpointercapture="endTouch"
    @click.capture="handleClick"
    @contextmenu="
      touchTilt && holographic && !locked && $event.preventDefault()
    "
  >
    <span v-if="quantity && quantity > 1" class="quantity">
      <span
        v-if="holographicQuantity"
        :aria-label="`${holographicQuantity} holographiques`"
        ><span class="quantity-holo-star" aria-hidden="true">✧</span>
        {{ holographicQuantity }}</span
      >
      <span
        v-if="classicQuantity"
        :aria-label="`${classicQuantity} classiques`"
        >{{ classicQuantity }}</span
      >
    </span>
    <div class="card-image">
      <img
        :src="locked ? '/images/guest-placeholder.svg' : card.imageUrl"
        :srcset="locked ? undefined : optimizedImages[card.imageUrl]"
        :alt="locked ? 'Invité à découvrir' : card.name"
        loading="lazy"
        :draggable="false"
      />
      <div
        v-if="holographic && !locked"
        class="holo-surface"
        aria-hidden="true"
      >
        <span class="holo-foil" />
        <span class="holo-sparkle" />
        <span class="holo-glare" />
      </div>
      <UIcon
        v-if="locked"
        name="i-lucide-lock-keyhole"
        class="locked-icon"
        aria-hidden="true"
      />
    </div>
    <div class="card-caption">
      <span class="card-name"
        >{{ card.name
        }}<span
          v-if="holographic && !locked"
          class="card-holo-star"
          aria-label="Carte holographique"
        >
          ✧</span
        ></span
      ><span class="card-description">
        <span class="card-status">{{ locked ? 'À découvrir' : status }}</span>
        <span v-if="!locked && detail" class="card-detail">{{ detail }}</span>
      </span>
    </div>
  </article>
</template>
