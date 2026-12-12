import type { ImageDraft } from './image-state'

interface EditCandidate {
  id: string
  source: string
  capabilities: { imageEditing?: boolean; inpainting?: boolean }
}

/** The selected model if it can edit images, else the first imported model that can. */
export function pickEditModel<T extends EditCandidate>(
  models: readonly T[],
  preferredId: string | null,
): T | undefined {
  return (
    models.find((entry) => entry.id === preferredId && entry.capabilities.imageEditing) ??
    models.find((entry) => entry.source !== 'builtin' && entry.capabilities.imageEditing)
  )
}

/** Restore-time capability view of the available image models. */
export function editingCapabilities(models: readonly EditCandidate[]) {
  return models.map((model) => ({
    id: model.id,
    imageEditing: model.capabilities.imageEditing === true,
    inpainting: model.capabilities.inpainting === true,
  }))
}

/** A fresh edit of an existing work: same size, empty prompt, the work as the only reference. */
export function editArtifactDraft(
  form: ImageDraft,
  modelId: string,
  size: { width: number; height: number },
): ImageDraft {
  return {
    ...form,
    modelId,
    mode: 'edit',
    prompt: '',
    referenceIds: [],
    maskId: null,
    strength: 1,
    width: size.width,
    height: size.height,
    steps: 40,
  }
}
