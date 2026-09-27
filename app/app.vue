<script setup lang="ts">
const { identityError } = useUser()
</script>
<template>
  <UApp>
    <div class="app-shell">
      <header class="site-header">
        <NuxtLink to="/" class="wordmark">A <span>&</span> K</NuxtLink
        ><span class="header-caption">La collection des invités</span
        ><UIcon name="i-lucide-heart" class="header-heart" aria-hidden="true" />
      </header>
      <main id="main">
        <UAlert
          v-if="identityError"
          color="error"
          :description="identityError"
          class="mx-5 mt-6"
        /><NuxtPage v-else />
      </main>
      <BottomNavigation />
    </div>
  </UApp>
</template>
