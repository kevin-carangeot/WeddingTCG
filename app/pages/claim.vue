<script setup lang="ts">
import { z } from 'zod'
import type { OwnedCard, UserState } from '../../shared/types/game'
import { errorMessage } from '../utils/errors'
const route = useRoute()
const { api, setUser } = useUser()
const { refresh } = useCollection()
const toast = useToast()
const error = ref<string | null>(null)
const receivedCardId = useState<string | null>('received-card-id', () => null)
onMounted(async () => {
  const token = z.uuid().safeParse(route.query.token)
  if (!token.success) {
    error.value = 'Ce lien de don est invalide.'
    return
  }
  try {
    const response = await api<{
      card: OwnedCard
      user: UserState
      alreadyClaimed: boolean
    }>(`/api/gifts/${token.data}/claim`, { method: 'POST' })
    setUser(response.user)
    receivedCardId.value = response.card.cardId
    await refresh().catch(() => {})
    toast.add({
      title: response.alreadyClaimed
        ? 'Cette carte est déjà à vous'
        : 'Une nouvelle carte !',
      description: 'Retrouvez-la dans votre collection.',
      color: 'success',
    })
    await navigateTo('/collection', { replace: true })
  } catch (e) {
    error.value = errorMessage(e)
  }
})
</script>
<template>
  <section class="claim-page">
    <p class="eyebrow">UN CADEAU POUR VOUS</p>
    <h1 class="hero-title">
      {{ error ? 'Ce don est indisponible.' : 'Une rencontre arrive…' }}
    </h1>
    <UAlert
      v-if="error"
      color="warning"
      :description="error"
      class="my-6 text-left"
    /><UProgress v-else class="my-8" /><UButton
      v-if="error"
      size="xl"
      to="/collection"
      block
      >Voir ma collection</UButton
    >
  </section>
</template>
