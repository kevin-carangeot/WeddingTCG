<script setup lang="ts">
import type { Html5Qrcode } from 'html5-qrcode'
import { parseClaimUrl } from '../utils/claimUrl'
import ErrorNotice from '../components/ErrorNotice.vue'
const active = ref(false)
const busy = ref(false)
const error = ref<string | null>(null)
let scanner: Html5Qrcode | null = null
let leaving = false
let navigating = false
async function stop() {
  if (scanner?.isScanning) await scanner.stop().catch(() => {})
  scanner = null
  active.value = false
}
async function start() {
  if (busy.value || active.value) return
  busy.value = true
  error.value = null
  try {
    const { Html5Qrcode } = await import('html5-qrcode')
    if (leaving) return
    const instance = new Html5Qrcode('qr-reader')
    scanner = instance
    await instance.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 220, height: 220 } },
      async (text) => {
        if (navigating || leaving) return
        const token = parseClaimUrl(text, window.location.origin)
        if (!token) {
          error.value = 'Ce QR code ne correspond pas à un don de ce jeu.'
          return
        }
        navigating = true
        await stop()
        if (!leaving) await navigateTo({ path: '/claim', query: { token } })
      },
      () => {},
    )
    if (leaving) {
      if (instance.isScanning) await instance.stop().catch(() => {})
      scanner = null
      return
    }
    active.value = true
  } catch {
    error.value =
      'La caméra est inaccessible. Autorisez son accès dans votre navigateur, puis réessayez. Sur téléphone, le site doit utiliser HTTPS.'
    await stop()
  } finally {
    busy.value = false
  }
}
onBeforeUnmount(() => {
  leaving = true
  void stop()
})
</script>
<template>
  <section class="scan-page">
    <div class="page-intro">
      <p class="eyebrow">UN CADEAU ENTRE INVITÉS</p>
      <h1 class="hero-title">Scannez une carte</h1>
      <p class="intro-copy">
        Un invité vous offre une carte ?<br />Placez son QR code dans le cadre.
      </p>
    </div>
    <div class="scanner-panel">
      <div id="qr-reader" class="w-full" />
      <div v-if="!active && !busy" class="scan-placeholder">
        <UIcon name="i-lucide-scan-line" />
        <p class="scan-copy">La caméra s’ouvre à votre demande.</p>
      </div>
    </div>
    <ErrorNotice
      v-if="error"
      icon="i-lucide-scan-line"
      :description="error"
      class="mb-5 text-left"
    /><UButton
      v-if="!active"
      size="xl"
      block
      icon="i-lucide-camera"
      :loading="busy"
      @click="start"
      >Activer la caméra</UButton
    ><UButton
      v-else
      size="xl"
      block
      color="neutral"
      variant="outline"
      @click="stop"
      >Arrêter la caméra</UButton
    >
    <p class="quiet-note mt-5">
      La carte rejoint automatiquement votre collection.
    </p>
  </section>
</template>
