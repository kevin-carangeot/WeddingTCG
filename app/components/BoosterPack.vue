<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
const props = defineProps<{ disabled?: boolean; opening?: boolean }>()
const emit = defineEmits<{ open: [] }>()
const pack = ref<HTMLElement | null>(null)
const animating = ref(false)
const holoOpening = ref(false)
let animation: Animation | undefined
function open() {
  if (!props.disabled && !props.opening) emit('open')
}
async function animate(holographic = false) {
  if (
    !pack.value ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return
  animating.value = true
  holoOpening.value = holographic
  animation = pack.value.animate(
    [
      { transform: 'rotate(-5deg) scale(1)', opacity: 1 },
      { transform: 'rotate(2deg) scale(1.06)', opacity: 1, offset: 0.35 },
      {
        transform: 'rotate(-3deg) scale(1.1) translateY(-14px)',
        opacity: 1,
        offset: 0.65,
      },
      { transform: 'rotate(0deg) scale(1.15) translateY(-35px)', opacity: 0 },
    ],
    { duration: 650, easing: 'ease-in-out', fill: 'forwards' },
  )
  await animation.finished.catch(() => {})
}
function resetAnimation() {
  animation?.cancel()
  animation = undefined
  animating.value = false
  holoOpening.value = false
}
onBeforeUnmount(resetAnimation)
defineExpose({ animate, resetAnimation })
</script>
<template>
  <div
    class="pack-stage"
    :class="{ 'is-opening': animating, 'is-holo-opening': holoOpening }"
  >
    <div class="pack-halo" />
    <div v-if="holoOpening" class="pack-holo-sparks" aria-hidden="true">
      <span
        v-for="spark in 16"
        :key="spark"
        class="pack-holo-spark"
        :style="{
          '--spark-angle': `${spark * 22.5}deg`,
          '--spark-distance': `${125 + (spark % 3) * 25}px`,
          '--spark-delay': `${(spark % 4) * 35}ms`,
        }"
      />
    </div>
    <UButton
      class="pack-action"
      variant="link"
      color="neutral"
      :disabled="disabled || opening"
      :aria-busy="opening"
      aria-label="Ouvrir le paquet de trois cartes"
      @click="open"
    >
      <div ref="pack" class="booster-pack">
        <div class="pack-seal top" />
        <div class="pack-content">
          <span class="pack-edition">ÉDITION MARIAGE</span>
          <img
            src="/images/ak-monogramme.png"
            alt="Monogramme A et K"
            class="pack-monogram"
          />
          <div class="pack-couple">
            <span class="pack-names">Aurore &amp; Kévin</span>
            <span class="pack-date">10.10.2026</span>
          </div>
          <span class="pack-count">3 CARTES INVITÉS</span>
        </div>
        <div class="pack-seal bottom" />
      </div>
    </UButton>
  </div>
</template>
