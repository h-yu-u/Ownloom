<script setup lang="ts">
import { NAlert, NButton } from 'naive-ui'

defineProps<{ error: string | null; loading: boolean; disabled: boolean }>()
const emit = defineEmits<{ load: [] }>()
</script>

<template>
  <NButton :loading="loading" :disabled="disabled || loading" @click="emit('load')">{{
    error ? '重试加载更早消息' : '加载更早消息'
  }}</NButton>
  <NAlert v-if="error" type="error" role="alert">无法加载更早消息：{{ error }}</NAlert>
</template>
