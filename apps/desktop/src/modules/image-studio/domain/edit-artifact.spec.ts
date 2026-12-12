import { describe, expect, it } from 'vitest'
import { createImageDraft } from './image-draft'
import { editArtifactDraft, editingCapabilities, pickEditModel } from './edit-artifact'

const model = (id: string, source: string, imageEditing: boolean, inpainting = false) => ({
  id,
  source,
  capabilities: { imageEditing, inpainting },
})

describe('editing an existing image', () => {
  it('keeps the selected model only when it can edit, else takes an imported editor', () => {
    const models = [
      model('builtin-edit', 'builtin', true),
      model('text-to-image', 'local', false),
      model('editor', 'local', true),
    ]
    expect(pickEditModel(models, 'builtin-edit')?.id).toBe('builtin-edit')
    expect(pickEditModel(models, 'text-to-image')?.id).toBe('editor')
    expect(pickEditModel([model('builtin-edit', 'builtin', true)], null)).toBeUndefined()
  })

  it('reports capabilities as booleans for restore checks', () => {
    expect(editingCapabilities([model('a', 'local', true, true)])).toEqual([
      { id: 'a', imageEditing: true, inpainting: true },
    ])
  })

  it('starts an edit at the source size with a cleared prompt and inputs', () => {
    const form = { ...createImageDraft(), prompt: 'old', referenceIds: ['r'], maskId: 'm' }
    expect(editArtifactDraft(form, 'editor', { width: 768, height: 512 })).toMatchObject({
      modelId: 'editor',
      mode: 'edit',
      prompt: '',
      referenceIds: [],
      maskId: null,
      strength: 1,
      width: 768,
      height: 512,
      steps: 40,
    })
  })
})
