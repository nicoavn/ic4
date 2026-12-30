/** Deterministic per-attempt shuffle. Does not use answer keys. */

function hashSeed(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffleIds(ids: string[], seed: string): string[] {
  const next = [...ids]
  const rand = mulberry32(hashSeed(seed))
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1))
    const tmp = next[i]!
    next[i] = next[j]!
    next[j] = tmp
  }
  return next
}

function sameOrder(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i])
}

/** Shuffle displayed options for this attempt + question. */
export function presentedOptionIds(optionIds: string[], attemptId: string, questionId: string): string[] {
  if (optionIds.length < 2) return [...optionIds]
  let order = shuffleIds(optionIds, `${attemptId}::${questionId}::options`)
  if (sameOrder(order, optionIds)) {
    order = [...order.slice(1), order[0]!]
  }
  return order
}

function rotate(ids: string[], k: number): string[] {
  if (ids.length === 0) return []
  const n = ((k % ids.length) + ids.length) % ids.length
  return ids.slice(n).concat(ids.slice(0, n))
}

/**
 * Ranking start order for this attempt.
 * `rankStart` is a public non-ideal order; rotating it never yields a rotation
 * of the ideal key. Scoring still uses option ids.
 */
export function rankingStartOrder(
  optionIds: string[],
  attemptId: string,
  questionId: string,
  rankStart?: string[],
): string[] {
  const base = rankStart?.length === optionIds.length ? [...rankStart] : [...optionIds]
  if (base.length < 2) return base
  const seed = hashSeed(`${attemptId}::${questionId}::rank`)
  const k = 1 + (seed % (base.length - 1))
  return rotate(base, k)
}
