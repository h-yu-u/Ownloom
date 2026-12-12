import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { h } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RuntimeMetrics } from '@mlx-studio/api-client'
import AppProviders from '../../../app/AppProviders.vue'
import { createRuntimeController } from '../../../capabilities/runtime/controller'
import { configureRuntimeOverview } from '../../../capabilities/runtime/store'
import RuntimeSettingsPage from './RuntimeSettingsPage.vue'

const sample: RuntimeMetrics = {
  uptime_seconds: 1,
  disk_free_bytes: 1024 ** 3,
  process_max_rss_bytes: 1024 ** 2,
  worker_restarts: 0,
  active_jobs: 0,
  system_memory_total_bytes: 1024 ** 3 * 16,
  system_memory_used_bytes: 1024 ** 3 * 8,
  system_memory_available_bytes: 1024 ** 3 * 8,
  system_memory_used_percent: 50,
  worker_memory_bytes: 0,
}

function setup() {
  const gateway = {
    info: vi.fn(async () => ({ state: 'ready' })),
    metrics: vi.fn(async () => sample),
    restart: vi.fn(),
    diagnostics: vi.fn(),
  }
  configureRuntimeOverview(() => createRuntimeController({ gateway, exportFile: vi.fn() }))
  const wrapper = mount(AppProviders, { slots: { default: () => h(RuntimeSettingsPage) } })
  const restart = () => wrapper.findAll('button').find((button) => button.text() === '重启 Worker')!
  return { gateway, wrapper, restart }
}

describe('Runtime settings page', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('disables and marks the Worker restart button until the restart and its read finish', async () => {
    const { gateway, wrapper, restart } = setup()
    await flushPromises()
    let finish!: () => void
    gateway.restart.mockImplementation(() => new Promise<void>((resolve) => (finish = resolve)))

    await restart().trigger('click')
    expect(restart().attributes('disabled')).toBeDefined()
    expect(restart().classes()).toContain('n-button--loading')
    await restart().trigger('click')
    expect(gateway.restart).toHaveBeenCalledOnce()

    finish()
    await flushPromises()
    expect(restart().attributes('disabled')).toBeUndefined()
    expect(gateway.metrics).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('reports a failed restart and lets it be retried', async () => {
    const { gateway, wrapper, restart } = setup()
    await flushPromises()
    gateway.restart.mockRejectedValueOnce(new Error('Worker 未响应'))

    await restart().trigger('click')
    await flushPromises()
    expect(document.body.textContent).toContain('Worker 未响应')
    expect(restart().attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })
})
