<script setup lang="ts">
const route = useRoute()
const links = [
  { to: '/', label: 'Boosters', icon: 'i-lucide-sparkles' },
  { to: '/collection', label: 'Collection', icon: 'i-lucide-layers' },
  { to: '/scan', label: 'Scanner', icon: 'i-lucide-scan-line' },
]
</script>
<template>
  <nav class="bottom-nav" aria-label="Navigation principale">
    <UButton
      v-for="link in links"
      :key="link.to"
      :to="link.to"
      :icon="link.icon"
      :aria-current="route.path === link.to ? 'page' : undefined"
      :variant="route.path === link.to ? 'soft' : 'ghost'"
      :color="route.path === link.to ? 'primary' : 'neutral'"
      class="nav-item"
      >{{ link.label }}</UButton
    >
  </nav>
</template>
