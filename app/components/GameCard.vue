<script setup lang="ts">
import type { CardDefinition } from '../../shared/types/game'
import cardImages from '../assets/card-images.json'
const optimizedImages: Record<string, string> = cardImages
const props = defineProps<{
  card: CardDefinition
  holographic?: boolean
  locked?: boolean
  quantity?: number
}>()

function moveReflection(event: PointerEvent) {
  if (
    !props.holographic ||
    props.locked ||
    event.pointerType === 'touch' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return

  const card = event.currentTarget as HTMLElement
  const bounds = card.getBoundingClientRect()
  const x = Math.max(
    0,
    Math.min(1, (event.clientX - bounds.left) / bounds.width),
  )
  const y = Math.max(
    0,
    Math.min(1, (event.clientY - bounds.top) / bounds.height),
  )
  card.style.setProperty('--holo-x', `${x * 100}%`)
  card.style.setProperty('--holo-y', `${y * 100}%`)
  card.style.setProperty('--holo-shift-x', `${25 + x * 50}%`)
  card.style.setProperty('--holo-shift-y', `${25 + y * 50}%`)
  card.style.setProperty('--holo-rotate-x', `${(0.5 - y) * 10}deg`)
  card.style.setProperty('--holo-rotate-y', `${(x - 0.5) * 10}deg`)
  card.classList.add('is-holo-active')
}

function resetReflection(event: PointerEvent) {
  const card = event.currentTarget as HTMLElement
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
    :class="{ holographic: holographic && !locked, locked }"
    @pointermove="moveReflection"
    @pointerleave="resetReflection"
    @pointercancel="resetReflection"
  >
    <div class="card-image">
      <img
        :src="locked ? '/images/guest-placeholder.svg' : card.imageUrl"
        :srcset="locked ? undefined : optimizedImages[card.imageUrl]"
        :alt="locked ? 'Invité à découvrir' : card.name"
        loading="lazy"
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
      <span v-if="quantity && quantity > 1" class="quantity"
        >×{{ quantity }}</span
      >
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
      ><span class="card-description">{{
        locked ? 'À découvrir' : card.description
      }}</span>
    </div>
  </article>
</template>
