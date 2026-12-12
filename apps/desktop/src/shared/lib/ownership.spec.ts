import { describe, expect, it } from 'vitest'
import { Ownership } from './ownership'

describe('Ownership', () => {
  it('lets a claim supersede earlier work in the same scope', () => {
    const ownership = new Ownership()
    const first = ownership.claim()
    const second = ownership.claim()
    expect(ownership.owns(first)).toBe(false)
    expect(ownership.owns(second)).toBe(true)
  })

  it('lets captured work share the scope until it is invalidated', () => {
    const ownership = new Ownership()
    const a = ownership.owner
    const b = ownership.owner
    expect(ownership.owns(a) && ownership.owns(b)).toBe(true)
    ownership.invalidate()
    expect(ownership.owns(a) || ownership.owns(b)).toBe(false)
    expect(ownership.owns(ownership.owner)).toBe(true)
  })
})
