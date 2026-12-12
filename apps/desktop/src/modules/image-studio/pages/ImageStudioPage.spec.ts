import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AppProviders from '../../../app/AppProviders.vue'
import type { ImageGateway } from '../application/ports'
import { createImageController } from '../presentation/image-controller'
import { configureImageWorkspace, useImageStudioStore } from '../stores/image-studio.store'
import ImageStudioPage from './ImageStudioPage.vue'

function gateway(): ImageGateway {
  return {
    listJobs: vi.fn(async () => []),
    history: vi.fn(async () => []),
    artifact: vi.fn(),
    generate: vi.fn(),
    job: vi.fn(),
    cancel: vi.fn(),
    image: vi.fn(),
    upload: vi.fn(),
    metadata: vi.fn(),
    attachment: vi.fn(),
  }
}

async function render() {
  configureImageWorkspace(() =>
    createImageController({
      directory: { items: [], loading: false, error: null, refresh: vi.fn() },
      refreshModels: vi.fn(async () => undefined),
      exportImage: vi.fn(),
      gateway: gateway(),
    }),
  )
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/image-studio', component: { render: () => null } }],
  })
  await router.push('/image-studio')
  await router.isReady()
  const wrapper = mount(AppProviders, {
    slots: { default: () => h(ImageStudioPage) },
    global: {
      plugins: [router],
      stubs: {
        TextAssistant: true,
        ImageControls: true,
        ImagePreview: true,
        ImageHistory: true,
        ImageTasks: true,
        ImageMaskEditor: true,
      },
    },
  })
  await flushPromises()
  return wrapper
}

describe('Image Studio page bindings', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: vi.fn() })
  })
  afterEach(() => vi.unstubAllGlobals())

  it.each(['submitting', 'uploading', 'preparingEdit', 'loading'] as const)(
    'locks the prompt assistant and controls while %s',
    async (flag) => {
      const wrapper = await render()
      const store = useImageStudioStore()
      const controls = () => wrapper.findComponent({ name: 'ImageControls' })
      const assistant = () => wrapper.findComponent({ name: 'TextAssistant' })
      expect(controls().props('locked')).toBe(false)
      expect(assistant().props('disabled')).toBe(false)

      store[flag] = true
      await flushPromises()
      expect(controls().props('locked')).toBe(true)
      expect(assistant().props('disabled')).toBe(true)

      store[flag] = false
      await flushPromises()
      expect(controls().props('locked')).toBe(false)
      wrapper.unmount()
    },
  )
})
