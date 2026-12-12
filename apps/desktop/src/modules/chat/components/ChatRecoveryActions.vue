<script setup lang="ts">
import { NButton } from 'naive-ui'
import { computed } from 'vue'
import type { ChatState } from '../domain/chat-state'

const props = defineProps<{ state: ChatState; disabled: boolean }>()
const emit = defineEmits<{
  retry: [mode: 'refresh_web' | 'local_only']
  models: []
}>()
const asked = computed(
  () => props.state.status === 'error' && props.state.messages.some((item) => item.role === 'user'),
)
const webFailure = computed(() => props.state.errorCode?.startsWith('WEB_') === true)
</script>

<template>
  <div v-if="asked && webFailure">
    <NButton :disabled="disabled" @click="emit('retry', 'refresh_web')">重试联网</NButton>
    <NButton :disabled="disabled" @click="emit('retry', 'local_only')">使用本地资料回答</NButton>
  </div>
  <p v-if="state.errorCode?.includes('CONTEXT')" role="status">
    请减少资料、调整输出长度或选择更大上下文的模型。
  </p>
  <NButton v-if="state.errorCode?.startsWith('MODEL_')" @click="emit('models')"
    >选择或重新加载模型</NButton
  >
</template>
