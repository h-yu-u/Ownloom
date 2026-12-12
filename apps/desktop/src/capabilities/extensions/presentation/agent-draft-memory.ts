import { computed, ref, type Ref } from 'vue'
import { ScopedTextDrafts, type TextDraftSnapshot } from '../../../shared/lib/scoped-text-drafts'
import type { AgentChatRequest } from '@mlx-studio/api-client'
export { copyExtensionSelection as copySelection } from '@mlx-studio/api-client'
export interface PendingAgentSubmission {
  targetSessionId: string
  request: Readonly<AgentChatRequest>
  draft: TextDraftSnapshot
  state: 'submitting' | 'unknown'
}
export function createAgentDraftMemory() {
  const revision = ref(0)
  return {
    drafts: new ScopedTextDrafts(() => revision.value++),
    revision,
    lastSessionId: '',
    unboundKey: `agent:new:${crypto.randomUUID()}`,
    submissions: new Map<string, PendingAgentSubmission>(),
    createUncertain: false,
    createReviewed: false,
  }
}
export type AgentDraftMemory = ReturnType<typeof createAgentDraftMemory>

/** Reactive views of the draft memory for the session the Agent panel shows. */
export function createAgentDraftView(memory: AgentDraftMemory, sessionId: Ref<string>) {
  const key = computed(() =>
    sessionId.value ? `agent:session:${sessionId.value}` : memory.unboundKey,
  )
  const text = computed({
    get: () => {
      void memory.revision.value
      return memory.drafts.get(key.value).text
    },
    set: (value: string) => {
      memory.drafts.edit(key.value, value)
    },
  })
  const recovery = computed(() => {
    void memory.revision.value
    return [...memory.submissions.values()].filter((ticket) => ticket.state === 'unknown')
  })
  const creationUncertain = computed(() => {
    void memory.revision.value
    return memory.createUncertain
  })
  return { key, text, recovery, creationUncertain }
}
