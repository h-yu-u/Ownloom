import type { Conversation, ConversationPatch } from '@mlx-studio/api-client'
import type { Ref } from 'vue'
import { createExportOperation } from '../../../shared/lib/export-operation'
import type { FileExportResult } from '../../../shared/lib/file-export'
import type { ChatGateway } from '../application/ports'
import { conversationTitle } from '../domain/conversation-list'
import type { ChatState } from '../domain/chat-state'
import { formatConversation } from '../domain/export-conversation'

interface Dependencies {
  gateway: Pick<ChatGateway, 'update'>
  conversations: Ref<Conversation[]>
  conversationId: Ref<string | null>
  state: Ref<ChatState>
  pending: Ref<boolean>
  /** True while a reply, submission or navigation owns the workspace. */
  blocked(): boolean
  exportText(content: string, filename: string, signal?: AbortSignal): Promise<FileExportResult>
}

/** Sidebar metadata edits and Markdown export, which never change the open thread. */
export function createChatConversationActions(deps: Dependencies) {
  async function update(id: string, patch: ConversationPatch): Promise<void> {
    if (deps.blocked()) return
    deps.pending.value = true
    try {
      const updated = await deps.gateway.update(id, patch)
      deps.conversations.value = deps.conversations.value.map((item) =>
        item.id === id ? updated : item,
      )
    } finally {
      deps.pending.value = false
    }
  }
  async function renameConversation(id: string, title: string): Promise<void> {
    await update(id, { title: conversationTitle(title) })
  }
  async function toggleConversationPin(id: string): Promise<void> {
    const item = deps.conversations.value.find((entry) => entry.id === id)
    if (item) await update(id, { pinned: !item.pinned })
  }
  const exporting = createExportOperation()
  async function exportConversation() {
    const id = deps.conversationId.value
    const title = deps.conversations.value.find((item) => item.id === id)?.title ?? '本地对话'
    const content = formatConversation(title, deps.state.value.messages)
    return exporting.run({
      id: id ?? 'new',
      read: async () => new Blob([content]),
      write: (_blob, signal) => deps.exportText(content, 'ownloom-conversation.md', signal),
    })
  }
  return {
    renameConversation,
    toggleConversationPin,
    exportConversation,
    exportPending: exporting.pending,
    dispose: exporting.invalidate,
  }
}
