<script setup lang="ts">
withDefaults(
  defineProps<{
    description: string
    icon?: string
    retry?: boolean
    busy?: boolean
  }>(),
  { icon: 'i-lucide-wifi-off', retry: false, busy: false },
)
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="error-notice" role="alert" aria-atomic="true">
    <span class="error-notice-icon" aria-hidden="true">
      <UIcon :name="icon" />
    </span>
    <div class="error-notice-content">
      <p class="error-notice-description">{{ description }}</p>
      <button
        v-if="retry"
        type="button"
        class="error-notice-retry"
        :disabled="busy"
        :aria-busy="busy"
        @click.stop="$emit('retry')"
      >
        <UIcon name="i-lucide-rotate-ccw" aria-hidden="true" />
        {{ busy ? 'Nouvelle tentative…' : 'Réessayer' }}
      </button>
      <div v-if="$slots.action" class="error-notice-action">
        <slot name="action" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.error-notice {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  width: 100%;
  padding: 20px;
  border: 1px solid #ca87982b;
  border-radius: 18px;
  background: linear-gradient(135deg, #ca879810, #ca879804), #1b1a20;
  text-align: left;
}
.error-notice-icon {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 1px solid #ca879821;
  border-radius: 12px;
  background: #ca87980e;
  color: #ca8798;
  font-size: 19px;
}
.error-notice-content {
  flex: 1;
  min-width: 0;
}
.error-notice-description {
  margin: 0;
  color: #a9a1a7;
  font-size: 13px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}
.error-notice-retry {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  margin-top: 4px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #b88d99;
  font-size: 12px;
  font-weight: 400;
  cursor: pointer;
  transition: color 0.2s;
}
.error-notice-retry:hover:not(:disabled) {
  color: #e0a9b7;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.error-notice-retry:focus-visible {
  outline: 2px solid #ca8798;
  outline-offset: 3px;
}
.error-notice-retry:disabled {
  opacity: 0.6;
  cursor: wait;
}
.error-notice-action {
  margin-top: 14px;
}
@media (max-width: 380px) {
  .error-notice {
    gap: 10px;
    padding: 16px;
  }
}
</style>
