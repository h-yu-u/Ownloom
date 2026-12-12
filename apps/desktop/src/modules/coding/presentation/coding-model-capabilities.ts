import { ref } from 'vue'
import { ensureModelCapability } from '../application/ensure-model-capability'
import type { CodingCapability, CodingGateway } from '../application/ports'

/** Which models passed the Coding tool-call check, and the check while it runs. */
export function createCodingModelCapabilities(gateway: Pick<CodingGateway, 'verifyModel'>) {
  const capabilities = ref<CodingCapability[]>([])
  const preparing = ref(false)
  async function prepare(id: string, force = false): Promise<void> {
    await ensureModelCapability(
      id,
      {
        gateway,
        capabilities: () => capabilities.value,
        update: (result) => {
          capabilities.value = [
            ...capabilities.value.filter((item) => item.id !== result.id),
            result,
          ]
        },
        preparing: (value) => {
          preparing.value = value
        },
      },
      force,
    )
  }
  /** Drop a model's result so the next run checks it again. */
  function forget(id: string): void {
    capabilities.value = capabilities.value.filter((item) => item.id !== id)
  }
  return { capabilities, preparing, prepare, forget }
}
