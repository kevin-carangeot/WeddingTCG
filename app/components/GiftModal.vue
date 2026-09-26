<script setup lang="ts">
import type { CardDefinition, OwnedCard } from '../../shared/types/game'
import { errorMessage } from '../utils/errors'
const props = defineProps<{ card: CardDefinition; items: OwnedCard[] }>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ claimed: [] }>()
const toast = useToast()
const busy = ref(false)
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
watch(open, () => {
  reset()
  creationError.value = null
})
async function give(item: OwnedCard) {
  if (busy.value) return
  busy.value = true
  creationError.value = null
  try {
    await create(item.id)
  } catch (e) {
    creationError.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    :title="`Donner ${card.name}`"
    description="Un cadeau à partager avec un autre invité."
    ><template #body
      ><div class="gift-body">
        <template v-if="qrUrl"
          ><p class="gift-copy">
            Présentez ce QR code à un autre invité.<br />Il recevra cet
            exemplaire de votre carte.
          </p>
          <img
            :src="qrUrl"
            class="qr-image"
            alt="QR code pour récupérer la carte"
          />
          <p class="gift-waiting">En attente du scan…</p>
          <UAlert v-if="error" color="warning" :description="error" />
          <p class="gift-copy">
            Vous pouvez fermer puis retrouver ce QR en sélectionnant cet
            exemplaire.
          </p></template
        ><template v-else
          ><p class="gift-copy">
            {{ items.length }} exemplaire{{ items.length > 1 ? 's' : '' }} dans
            votre collection.<br />Choisissez celui que vous souhaitez offrir.
          </p>
          <div class="gift-options">
            <UButton
              v-for="(item, index) in items"
              :key="item.id"
              size="xl"
              block
              :variant="item.isHolographic ? 'soft' : 'outline'"
              :loading="busy"
              @click="give(item)"
              >{{ item.isHolographic ? '✧ Holographique' : 'Classique' }} ·
              {{ index + 1 }}
              {{ item.pendingGiftId ? '— Voir le QR' : '— Donner' }}</UButton
            >
          </div>
          <UAlert
            v-if="creationError"
            class="mt-4"
            color="error"
            :description="creationError"
        /></template></div></template
  ></UModal>
</template>
