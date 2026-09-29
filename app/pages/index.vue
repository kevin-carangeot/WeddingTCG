<script setup lang="ts">
import type { BoosterResponse, OwnedCard } from '../../shared/types/game'
import { errorMessage } from '../utils/errors'
import ErrorNotice from '../components/ErrorNotice.vue'
const { user, api, setUser } = useUser()
const { collection, refresh } = useCollection()
const { formatted } = useCountdown()
const loading = ref(true)
const opening = ref(false)
const pack = useTemplateRef('pack')
const unavailable = computed(
  () =>
    loading.value ||
    opening.value ||
    !user.value ||
    user.value.boostersCount === 0 ||
    !!error.value,
)
let disposed = false
onBeforeUnmount(() => {
  disposed = true
})
const error = ref<string | null>(null)
const revealOpen = ref(false)
const revealed = ref<OwnedCard[]>([])
const toast = useToast()
async function load() {
  loading.value = true
  error.value = null
  try {
    await refresh()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)
async function open() {
  if (unavailable.value || revealOpen.value) return
  opening.value = true
  try {
    const response = await api<BoosterResponse>('/api/boosters/open', {
      method: 'POST',
    })
    if (disposed) return
    await pack.value?.animate(response.cards.some((card) => card.isHolographic))
    if (disposed) return
    setUser(response.user)
    revealed.value = response.cards
    revealOpen.value = true
    if (collection.value) collection.value.items.unshift(...response.cards)
  } catch (e) {
    if (disposed) return
    toast.add({
      title: 'Ouverture interrompue',
      description: errorMessage(e),
      color: 'primary',
      icon: 'i-lucide-wifi-off',
    })
    void load()
  } finally {
    pack.value?.resetAnimation()
    opening.value = false
  }
}
</script>
<template>
  <section class="home-page">
    <div class="page-intro">
      <p class="eyebrow">UN JOUR UNIQUE. DES VISAGES INOUBLIABLES.</p>
      <h1 class="hero-title">Attrapez-les tous !</h1>
      <p class="intro-copy">Ouvrez, collectionnez, partagez.</p>
    </div>
    <BoosterPack
      ref="pack"
      :disabled="unavailable"
      :opening="opening"
      @open="open"
    />
    <div class="home-controls">
      <UButton
        variant="link"
        color="primary"
        size="lg"
        block
        class="open-label"
        :disabled="unavailable"
        :aria-busy="opening"
        @click="open"
        >{{ opening ? 'Ouverture…' : 'Ouvrir' }}</UButton
      >

      <ErrorNotice
        v-if="error"
        :description="error"
        retry
        :busy="loading"
        @retry="load"
      />
      <div
        class="stock-line"
        :aria-label="`${user?.boostersCount ?? '—'} paquets disponibles sur 5`"
      >
        <strong>{{ user?.boostersCount ?? '—' }} <span>/ 5</span></strong>
      </div>
      <div class="countdown-line">
        <span>{{
          user?.boostersCount === 5
            ? 'Votre réserve de paquets est pleine'
            : 'Prochain paquet dans'
        }}</span
        ><time v-if="user && user.boostersCount < 5">{{ formatted }}</time>
      </div>
    </div>
    <UModal
      v-model:open="revealOpen"
      fullscreen
      :dismissible="false"
      :close="false"
      title="Ouverture de votre paquet"
      description="Révélez vos trois cartes une par une."
      :ui="{
        content: 'reveal-fullscreen',
        header: 'sr-only',
        body: 'flex min-h-0 flex-1 items-center justify-center overflow-y-auto p-0',
      }"
      ><template #body
        ><BoosterReveal
          :key="revealed[0]?.id"
          :cards="revealed"
          :definitions="collection?.cards ?? []"
          @close="revealOpen = false" /></template
    ></UModal>
  </section>
</template>
