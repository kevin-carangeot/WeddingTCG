<script setup lang="ts">
import type { CardDefinition } from '../../shared/types/game'
defineProps<{
  card: CardDefinition
  holographic?: boolean
  locked?: boolean
  quantity?: number
}>()
</script>
<template>
  <article class="game-card" :class="{ holographic, locked }">
    <div class="card-image">
      <img
        :src="card.imageUrl"
        :alt="locked ? 'Invité à découvrir' : card.name"
        loading="lazy"
      /><span v-if="holographic && !locked" class="holo-label"
        >✧ HOLOGRAPHIQUE</span
      ><span v-if="locked" class="locked-icon" aria-hidden="true">◇</span
      ><span v-if="quantity && quantity > 1" class="quantity"
        >×{{ quantity }}</span
      >
    </div>
    <div class="card-caption">
      <span class="card-name">{{ card.name }}</span
      ><span class="card-description">{{
        locked ? 'À découvrir' : card.description
      }}</span>
    </div>
  </article>
</template>
