import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AppProviders from '../../../app/AppProviders.vue'
import CodingPage from './CodingPage.vue'

const actions = vi.hoisted(() => ({
  loadWorkspace: vi.fn(async () => undefined),
  cancel: vi.fn(async () => undefined),
  cancelActive: vi.fn(async () => undefined),
  dispose: vi.fn(),
  toggleInspector: vi.fn(),
}))

vi.mock('../stores/coding.store', async () => {
  const { defineStore } = await import('pinia')
  return {
    useCodingStore: defineStore('coding-page-test', {
      state: () => ({
        projects: [] as unknown[],
        sessions: [] as unknown[],
        projectId: '',
        sessionId: '',
        active: null as null | { sessionId: string; status: string; mode: string },
        pending: false,
        busy: false,
        preparingModel: false,
        sessionsHasMore: false,
        snapshot: null,
        panel: null as null | string,
        error: null as null | string,
        draftText: '',
        models: [],
        selectedModelId: '',
        verifyAfter: false,
        mode: 'develop',
        permissionMode: 'ask',
        changes: [],
        selectedChange: null,
        fileList: [],
        fileContent: '',
        filePath: '',
        inspectorError: null,
        changesHasMore: false,
        inspectorPending: false,
      }),
      actions,
    }),
  }
})

async function render() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/coding', component: { render: () => null } }],
  })
  await router.push('/coding')
  await router.isReady()
  const wrapper = mount(AppProviders, {
    slots: { default: () => h(CodingPage) },
    global: {
      plugins: [router],
      stubs: {
        CodingSidebar: true,
        CodingTimeline: true,
        CodingComposer: {
          name: 'CodingComposer',
          emits: ['stop'],
          template: '<div><slot name="capabilities" /></div>',
        },
        CodingInspector: true,
        ApprovalCard: true,
        CapabilityPicker: true,
        RuntimeStatus: true,
        RuntimeStatusBanner: true,
      },
    },
  })
  await flushPromises()
  const { useCodingStore } = await import('../stores/coding.store')
  return { wrapper, store: useCodingStore() as unknown as Record<string, unknown> }
}

describe('Coding page bindings', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('shows the Runtime as busy while the model check runs', async () => {
    const { wrapper, store } = await render()
    const status = () => wrapper.findComponent({ name: 'RuntimeStatusBanner' })
    expect(status().props('busy')).toBe(false)
    store.preparingModel = true
    await flushPromises()
    expect(status().props('busy')).toBe(true)
    wrapper.unmount()
  })

  it('keeps the inspector toggle and capability picker disabled until they can act', async () => {
    const { wrapper, store } = await render()
    const toggle = () => wrapper.get('[aria-controls="coding-project-inspector"]')
    const picker = () => wrapper.findComponent({ name: 'CapabilityPicker' })
    expect(toggle().attributes('disabled')).toBeDefined()
    expect(picker().props('disabled')).toBe(true)

    store.sessionId = 's'
    store.projectId = 'p'
    await flushPromises()
    expect(toggle().attributes('disabled')).toBeUndefined()
    expect(picker().props('disabled')).toBe(false)

    store.pending = true
    await flushPromises()
    expect(picker().props('disabled')).toBe(true)
    wrapper.unmount()
  })

  it('stops the model check itself while it runs, and the run otherwise', async () => {
    const { wrapper, store } = await render()
    const composer = () => wrapper.findComponent({ name: 'CodingComposer' })

    store.preparingModel = true
    await flushPromises()
    composer().vm.$emit('stop')
    expect(actions.cancelActive).toHaveBeenCalledOnce()
    expect(actions.cancel).not.toHaveBeenCalled()

    store.preparingModel = false
    await flushPromises()
    composer().vm.$emit('stop')
    expect(actions.cancel).toHaveBeenCalledOnce()
    wrapper.unmount()
  })
})
