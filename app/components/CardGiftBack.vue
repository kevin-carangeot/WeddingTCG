<script setup lang="ts">
import { computed } from 'vue'
import type { CardDefinition, OwnedCard } from '../../shared/types/game'
import { errorMessage } from '../utils/errors'
const props = defineProps<{ card: CardDefinition; items: OwnedCard[] }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ claimed: [] }>()
const toast = useToast()
const busy = ref(false)
const selectedItem = ref<OwnedCard | null>(null)
const creationError = ref<string | null>(null)
const { qrUrl, error, create, reset } = useGift(() => {
  toast.add({
    title: 'Carte offerte !',
    description: `${props.card.name} a rejoint une nouvelle collection.`,
    color: 'success',
  })
  open.value = false
  emit('claimed')
})
const variants = computed(() =>
  [
    props.items.find((item) => !item.isHolographic),
    props.items.find((item) => item.isHolographic),
  ].filter((item): item is OwnedCard => !!item),
)
let creationAttempt = 0
watch(
  [open, () => props.card.id],
  ([isOpen]) => {
    creationAttempt++
    busy.value = false
    reset()
    selectedItem.value = null
    creationError.value = null
    if (isOpen && variants.value.length === 1 && variants.value[0])
      void give(variants.value[0])
  },
  { immediate: true },
)
async function give(item: OwnedCard) {
  if (busy.value) return
  busy.value = true
  selectedItem.value = item
  const attempt = ++creationAttempt
  creationError.value = null
  try {
    await create(item.id)
  } catch (e) {
    if (attempt === creationAttempt) creationError.value = errorMessage(e)
  } finally {
    if (attempt === creationAttempt) busy.value = false
  }
}
</script>
<template>
  <div class="card-gift-body">
    <div class="card-gift-header">
      <h2 class="card-name">
        {{ card.name }}
        <span
          v-if="selectedItem?.isHolographic"
          class="card-holo-star"
          aria-label="Carte holographique"
          >✧</span
        >
      </h2>
    </div>
    <template v-if="qrUrl">
      <p class="gift-copy gift-instructions">
        Pour offrir cette carte, faites scanner ce QR code par un autre invité.
      </p>
      <img
        :src="qrUrl"
        class="qr-image"
        alt="QR code pour récupérer la carte"
      />
      <p class="gift-waiting">En attente du scan…</p>
      <UAlert v-if="error" color="warning" :description="error" />
    </template>
    <template v-else>
      <p v-if="variants.length > 1" class="gift-copy">
        Quelle variante souhaitez-vous offrir ?
      </p>
      <p v-else class="gift-copy" role="status">
        {{
          busy ? 'Préparation du QR code…' : 'Le QR code n’a pas pu être créé.'
        }}
      </p>
      <UButton
        v-if="variants.length === 1 && creationError && variants[0]"
        size="sm"
        block
        :loading="busy"
        @click.stop="give(variants[0])"
        >Réessayer</UButton
      >
      <div v-if="variants.length > 1" class="gift-options">
        <UButton
          v-for="item in variants"
          :key="item.id"
          size="sm"
          block
          :variant="item.isHolographic ? 'soft' : 'outline'"
          :loading="busy"
          @click.stop="give(item)"
        >
          {{ card.name }}
          <span
            v-if="item.isHolographic"
            class="card-holo-star"
            aria-label="Carte holographique"
            >✧</span
          >
        </UButton>
      </div>
      <UAlert
        v-if="creationError"
        class="mt-4"
        color="error"
        :description="creationError"
      />
    </template>
  </div>
</template>
