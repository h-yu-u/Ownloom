import { Ownership } from '../../shared/lib/ownership'

/** Abort reduces work; generation ownership keeps late replies from changing a new view. */
export class RequestScope {
  private ownership = new Ownership()
  private abort = new AbortController()
  private disposed = false
  get owner(): number {
    return this.ownership.owner
  }
  get signal(): AbortSignal {
    return this.abort.signal
  }
  owns(owner: number): boolean {
    return !this.disposed && this.ownership.owns(owner)
  }
  reset(): void {
    this.dispose()
    this.disposed = false
    this.abort = new AbortController()
  }
  dispose(): void {
    this.disposed = true
    this.ownership.invalidate()
    this.abort.abort()
  }
}

/** Preserve a submission number until both acceptance and the resulting view are confirmed. */
export class SubmissionIdentity {
  private previous?: { key: string; id: string }
  for(intent: unknown): string {
    const key = JSON.stringify(intent)
    if (this.previous?.key !== key) this.previous = { key, id: crypto.randomUUID() }
    return this.previous.id
  }
  clear(): void {
    this.previous = undefined
  }
}
