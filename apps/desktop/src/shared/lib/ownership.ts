/**
 * Owner tokens for late async results in one scope. Work records a token when it starts and
 * checks it before writing state; anything that moves the scope on makes older tokens stale.
 */
export class Ownership {
  private generation = 0
  /** The token for work that joins the scope without superseding work already in it. */
  get owner(): number {
    return this.generation
  }
  /** Supersede earlier work in this scope and return the new work's token. */
  claim(): number {
    return ++this.generation
  }
  /** The token the next claim or invalidation will produce, for work that expects exactly one. */
  get next(): number {
    return this.generation + 1
  }
  owns(owner: number): boolean {
    return owner === this.generation
  }
  /** Make every outstanding token stale: reset, scope switch or dispose. */
  invalidate(): void {
    this.generation++
  }
}
