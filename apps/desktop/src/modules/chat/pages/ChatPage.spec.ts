import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { h, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Conversation } from '@mlx-studio/api-client'
import AppProviders from '../../../app/AppProviders.vue'
import { createRuntimeController } from '../../../capabilities/runtime/controller'
import { configureRuntimeOverview } from '../../../capabilities/runtime/store'
import { createWebSearchController } from '../../../capabilities/web-search/controller'
import { configureWebSearch } from '../../../capabilities/web-search/store'
import { modelFixture } from '../../../test-fixtures/runtime'
import type { AttachmentGateway } from '../application/attachment-ports'
import type { ChatGateway } from '../application/ports'
import { createChatController } from '../presentation/chat-controller'
import { createChatDraftController } from '../presentation/chat-draft-controller'
import { configureChatWorkspace } from '../stores/chat.store'
import ChatPage from './ChatPage.vue'

const conversation = (id: string, extra: Partial<Conversation> = {}): Conversation => ({
  id,
  title: id,
  pinned: false,
  modelId: 'model',
  messages: [
    { id: 'm1', turnId: 't1', role: 'user', content: '你好', attachments: [], parameters: {} },
  ],
  ...extra,
})

function gateway(): ChatGateway {
  return {
    upload: vi.fn(),
    sequence: vi.fn(async () => 0),
    submit: vi.fn(async () => ({ jobId: 'job' })),
    attempt: vi.fn(async () => ({ jobId: 'job', state: 'queued' })),
    create: vi.fn(async () => conversation('created')),
    delete: vi.fn(),
    update: vi.fn(),
    cancel: vi.fn(),
    list: vi.fn(async () => [conversation('A')]),
    get: vi.fn(async (id: string) => conversation(id, { nextCursor: 'older' })),
    page: vi.fn(),
    job: vi.fn(),
  }
}

const attachments: AttachmentGateway = {
  upload: vi.fn(),
  metadata: vi.fn(),
  retry: vi.fn(),
  lease: vi.fn(async () => undefined),
  close: vi.fn(),
  thumbnail: vi.fn(),
  original: vi.fn(),
  text: vi.fn(),
}

async function render(chat: ChatGateway) {
  configureChatWorkspace(() =>
    createChatController({
      gateway: chat,
      draftFactory: (id) => createChatDraftController(id, attachments, vi.fn()),
      models: ref([modelFixture({ id: 'model' })]),
      refreshModels: vi.fn(async () => undefined),
      exportText: vi.fn(),
      observe: vi.fn(() => vi.fn()),
    }),
  )
  configureRuntimeOverview(() =>
    createRuntimeController({
      gateway: { info: vi.fn(), metrics: vi.fn(), restart: vi.fn(), diagnostics: vi.fn() },
      exportFile: vi.fn(),
    }),
  )
  configureWebSearch(() =>
    createWebSearchController({ get: vi.fn(), save: vi.fn(), test: vi.fn() }),
  )
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['/chat', '/models', '/settings', '/image-studio'].map((path) => ({
      path,
      component: { render: () => null },
    })),
  })
  await router.push('/chat?conversationId=A')
  await router.isReady()
  const wrapper = mount(AppProviders, {
    slots: { default: () => h(ChatPage) },
    global: {
      plugins: [router],
      stubs: {
        RuntimeStatus: true,
        RuntimeStatusBanner: true,
        ChatMessageList: true,
        ChatComposer: true,
        ChatInspector: true,
        AttachmentPreview: true,
      },
    },
  })
  await flushPromises()
  return { wrapper, router }
}

const button = (wrapper: ReturnType<typeof mount>, text: string) =>
  wrapper.findAll('button').find((item) => item.text() === text)

describe('Chat page bindings', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('disables the older-message button while a page reads, then offers an in-place retry', async () => {
    const chat = gateway()
    let fail!: (cause: Error) => void
    vi.mocked(chat.page!).mockReturnValueOnce(
      new Promise<Conversation>((_, reject) => {
        fail = reject
      }),
    )
    const { wrapper } = await render(chat)

    await button(wrapper, '加载更早消息')!.trigger('click')
    expect(button(wrapper, '加载更早消息')!.attributes('disabled')).toBeDefined()
    await button(wrapper, '加载更早消息')!.trigger('click')
    expect(chat.page).toHaveBeenCalledOnce()

    fail(new Error('history offline'))
    await flushPromises()
    expect(wrapper.text()).toContain('无法加载更早消息：history offline')
    expect(button(wrapper, '重试加载更早消息')!.attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })

  it('offers web recovery only for web failures and sends model failures to the library', async () => {
    const chat = gateway()
    const { wrapper, router } = await render(chat)
    const { useChatStore } = await import('../stores/chat.store')
    const store = useChatStore()

    store.state = { ...store.state, status: 'error', errorCode: 'WEB_TIMEOUT' }
    await flushPromises()
    expect(button(wrapper, '重试联网')).toBeDefined()
    expect(button(wrapper, '使用本地资料回答')).toBeDefined()

    store.state = { ...store.state, status: 'error', errorCode: 'MODEL_NOT_LOADED' }
    await flushPromises()
    expect(button(wrapper, '重试联网')).toBeUndefined()
    await button(wrapper, '选择或重新加载模型')!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/models')
    wrapper.unmount()
  })
})
