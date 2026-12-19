// State machine ng booth. Pure logic lang dito, walang camera o DOM, kaya madaling i-test.
//
// idle --start--> countdown --(bawat kuha)--> countdown ... --(lahat ng kuha)--> review
// review --retakeAll--> idle

export const POSES = [
  'Hug each other',
  'Pretend to be angry',
  'Laugh out loud',
  'Blow a kiss',
  'Peace sign',
  'Surprised face',
  'Wink',
  'Thumbs up',
] as const

export const SHOT_COUNTS = [6, 8, 10] as const
export const DELAY_OPTIONS = [3, 5, 10] as const

// Ilang beses pwedeng ulitin ang isang kuha kung madilim o malabo
export const MAX_RETRIES = 2

export type Phase = 'idle' | 'countdown' | 'review'

export interface BoothState {
  phase: Phase
  shots: string[] // JPEG data URL ng mga tinanggap na kuha
  total: number // ilang kuha ang kukunin sa session na ito
  delay: number // segundo ng countdown bago ang bawat kuha
  poseOn: boolean // ipakita ang pose prompt
  count: number // segundo na natitira sa countdown
  retries: number // ilang retake na ang nagawa para sa kasalukuyang kuha
  notice: string | null // mensahe sa user, hal. retake dahil madilim
  replaceIndex: number | null // kung may isang kuha lang na inuulit, ito ang posisyon nito
}

export const initialBoothState: BoothState = {
  phase: 'idle',
  shots: [],
  total: 8,
  delay: 3,
  poseOn: true,
  count: 0,
  retries: 0,
  notice: null,
  replaceIndex: null,
}

export type BoothAction =
  | { type: 'start' }
  | { type: 'tick' }
  | { type: 'shot'; dataUrl: string; good: boolean }
  | { type: 'retakeAll' }
  | { type: 'retakeOne'; index: number }
  | { type: 'cancelRetake' }
  | { type: 'setTotal'; total: number }
  | { type: 'setDelay'; delay: number }
  | { type: 'togglePose' }
  | { type: 'restore'; shots: string[] }

export function boothReducer(state: BoothState, action: BoothAction): BoothState {
  switch (action.type) {
    case 'start':
      if (state.phase !== 'idle') return state
      return { ...state, phase: 'countdown', count: state.delay, retries: 0, notice: null }

    case 'tick':
      if (state.phase !== 'countdown') return state
      return { ...state, count: Math.max(0, state.count - 1) }

    case 'shot': {
      if (state.phase !== 'countdown') return state

      // Auto-retake: hindi tinatanggap ang madilim o malabong kuha, uulitin lang ito
      if (!action.good && state.retries < MAX_RETRIES) {
        return {
          ...state,
          count: state.delay,
          retries: state.retries + 1,
          notice: `Shot ${state.shots.length + 1} was too dark or blurry. Retaking.`,
        }
      }

      // Isang kuha lang ang inuulit: palitan ito at bumalik sa review
      if (state.replaceIndex !== null) {
        const next = state.shots.map((s, i) => (i === state.replaceIndex ? action.dataUrl : s))
        return { ...state, phase: 'review', shots: next, count: 0, retries: 0, notice: null, replaceIndex: null }
      }

      const shots = [...state.shots, action.dataUrl]
      if (shots.length >= state.total) {
        return { ...state, phase: 'review', shots, count: 0, retries: 0, notice: null }
      }
      return { ...state, shots, count: state.delay, retries: 0, notice: null }
    }

    case 'retakeAll':
      return { ...state, phase: 'idle', shots: [], count: 0, retries: 0, notice: null, replaceIndex: null }

    case 'retakeOne':
      if (state.phase !== 'review' || action.index < 0 || action.index >= state.shots.length) return state
      return { ...state, phase: 'countdown', count: state.delay, retries: 0, notice: null, replaceIndex: action.index }

    case 'cancelRetake':
      if (state.replaceIndex === null) return state
      return { ...state, phase: 'review', count: 0, retries: 0, notice: null, replaceIndex: null }

    case 'setTotal':
      if (state.phase !== 'idle') return state
      return { ...state, total: action.total }

    case 'setDelay':
      if (state.phase !== 'idle') return state
      return { ...state, delay: action.delay }

    case 'togglePose':
      return { ...state, poseOn: !state.poseOn }

    case 'restore':
      if (action.shots.length === 0) return state
      return { ...state, phase: 'review', shots: action.shots, total: action.shots.length, count: 0, notice: null }
  }
}
