import { Ownership } from '../../../shared/lib/ownership'
import { createArtifactHistory } from '../../../capabilities/media'
import type { FileExportResult } from '../../../shared/lib/file-export'
import type { AudioGateway } from '../application/ports'
export function createAudioHistoryController(deps: {
  gateway: AudioGateway
  exportAudio(blob: Blob, id: string, signal?: AbortSignal): Promise<FileExportResult>
  onError(cause: unknown): void
}) {
  const history = createArtifactHistory({
    ...deps.gateway,
    content: deps.gateway.audio,
    export: deps.exportAudio,
  })
  const removing = new Set<string>()
  const ownership = new Ownership()
  async function remove(id: string): Promise<boolean> {
    if (removing.has(id)) return false
    removing.add(id)
    const owner = ownership.owner
    try {
      await deps.gateway.deleteArtifact(id)
      history.forget(id)
      if (ownership.owns(owner)) await history.loadHistory(true)
      return true
    } catch (cause) {
      if (ownership.owns(owner)) deps.onError(cause)
      return false
    } finally {
      removing.delete(id)
    }
  }
  return {
    ...history,
    remove,
    activate: () => {
      ownership.invalidate()
      history.activate()
    },
    dispose: () => {
      ownership.invalidate()
      history.dispose()
    },
  }
}
