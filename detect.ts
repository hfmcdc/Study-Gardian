export type Kind = 'device' | 'eyes' | 'missing' | 'head'
export const PRIORITY: Kind[] = ['device', 'eyes', 'missing', 'head']
export const LIMIT: Record<Kind, number> = { device: 10, eyes: 10, missing: 30, head: 30 }

export function createDetector() {
  let since: Partial<Record<Kind, number>> = {}, seen: Partial<Record<Kind, number>> = {}
  let spoken: Partial<Record<Kind, { at: number; n: number }>> = {}
  let last = 0
  const reset = () => { since = {}; seen = {}; spoken = {} }
  function step(flags: Record<Kind, boolean>, now: number) {
    if (now - last > 2000) reset() // a stalled tab must not count as continuous
    last = now
    for (const k of PRIORITY) {
      if (flags[k]) { since[k] ??= now; seen[k] = now }
      else if (now - (seen[k] ?? 0) > 1000) { delete since[k]; delete spoken[k] } // 1 s flicker grace
    }
    const active = PRIORITY.find(k => since[k] !== undefined && now - since[k]! >= LIMIT[k] * 1000) ?? null
    let remind: { kind: Kind; strict: boolean } | null = null
    if (active) {
      const s = spoken[active]
      if (!s || now - s.at >= 30000) {
        spoken[active] = { at: now, n: (s?.n ?? 0) + 1 }
        remind = { kind: active, strict: !!s }
      }
    }
    return { active, remind }
  }
  return { step, reset }
}
