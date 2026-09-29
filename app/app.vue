<script setup lang="ts">
const { identityError } = useUser()
function reload() {
  window.location.reload()
}
</script>
<template>
  <UApp>
    <div class="app-shell">
      <header class="site-header">
        <NuxtLink to="/" class="wordmark" aria-label="A et K"
          >A
          <UIcon
            name="i-lucide-heart"
            class="header-heart"
            aria-hidden="true"
          />
          K</NuxtLink
        ><span class="header-caption">La collection des invités</span>
      </header>
      <main id="main">
        <ErrorNotice
          v-if="identityError"
          icon="i-lucide-shield-alert"
          :description="identityError"
          class="identity-notice"
          retry
          @retry="reload"
        /><NuxtPage v-else />
      </main>
      <BottomNavigation />
    </div>
  </UApp>
</template>
