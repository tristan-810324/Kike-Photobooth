// Keeps the whole unsaved strip (shots, picks, design) in sessionStorage while the guest signs in,
// then gives it back (D20). Replaces the older pendingShots helper.

import type { StripDesign } from './design'

const KEY = 'kike.booth.session'

export interface BoothSession {
  shots: string[] // JPEG data URLs
  picked: number[] // indexes into shots, in strip order
  design: StripDesign
}

export function saveSession(session: BoothSession): boolean {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(session))
    return true
  } catch {
    return false // storage full or blocked
  }
}

export function clearSession() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // nothing to clear
  }
}

// Reads it without removing it. The page clears it once it has been restored.
export function peekSession(): BoothSession | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object') return null
    const s = data as Partial<BoothSession>
    if (!Array.isArray(s.shots) || !Array.isArray(s.picked) || !s.design) return null
    if (!s.shots.every((x) => typeof x === 'string' && x.startsWith('data:image/'))) return null
    const picked = s.picked.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < s.shots!.length)
    if (picked.length === 0) return null
    return { shots: s.shots, picked, design: s.design }
  } catch {
    return null
  }
}
