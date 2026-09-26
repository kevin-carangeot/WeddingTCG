<script setup lang="ts">
const route = useRoute()
const links = [
  { to: '/', label: 'Boosters', icon: 'i-lucide-rectangle-vertical' },
  { to: '/collection', label: 'Collection', icon: 'i-lucide-book-open' },
  { to: '/scan', label: 'Scanner', icon: 'i-lucide-camera' },
]
</script>
<template>
  <nav class="bottom-nav" aria-label="Navigation principale">
    <UButton
      v-for="link in links"
      :key="link.to"
      :to="link.to"
      :icon="link.icon"
      :aria-label="link.label"
      :ui="{ leadingIcon: 'size-6' }"
      :aria-current="route.path === link.to ? 'page' : undefined"
      :variant="route.path === link.to ? 'soft' : 'ghost'"
      :color="route.path === link.to ? 'primary' : 'neutral'"
      class="nav-item"
    />
  </nav>
</template>
