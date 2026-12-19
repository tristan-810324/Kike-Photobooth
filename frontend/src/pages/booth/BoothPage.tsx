import { useEffect, useReducer, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import AccountMenu from '../../features/auth/AccountMenu'
import { useAuth } from '../../features/auth/authContext'
import {
  DELAY_OPTIONS,
  POSES,
  SHOT_COUNTS,
  boothReducer,
  initialBoothState,
} from '../../features/booth/boothMachine'
import { captureFrame } from '../../features/booth/captureFrame'
import { flash, playShutter } from '../../features/booth/feedback'
import { useCamera, type CameraStatus } from '../../features/booth/useCamera'
import { defaultDesign, type StripDesign } from '../../features/strip/design'
import EditorStep from '../../features/strip/EditorStep'
import FinishStep from '../../features/strip/FinishStep'
import PickStep from '../../features/strip/PickStep'
import { clearSession, peekSession, saveSession } from '../../features/strip/session'
import { useImages } from '../../features/strip/useImages'
import '../../features/strip/strip.css'
import './Booth.css'

const CAMERA_MESSAGES: Record<Exclude<CameraStatus, 'starting' | 'ready'>, string> = {
  denied: 'Camera access was blocked. Allow the camera in your browser settings, then reload this page.',
  'no-camera': 'No camera was found on this device.',
  unsupported: "This browser can't use the camera. Try the latest Chrome, Edge, or Safari.",
  error: 'The camera could not start. Reload the page to try again.',
}

type Step = 'capture' | 'edit' | 'finish'

export default function BoothPage() {
  const { status: authStatus } = useAuth()
  const navigate = useNavigate()
  const { videoRef, status: camera } = useCamera()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)
  const [soundOn, setSoundOn] = useState(true)
  // Coming back from login: the whole unsaved strip is restored from the session (D20)
  const [restored] = useState(peekSession)
  const [state, dispatch] = useReducer(boothReducer, restored, (session) =>
    session
      ? { ...initialBoothState, phase: 'review' as const, shots: session.shots, total: session.shots.length }
      : initialBoothState,
  )
  const [holdError, setHoldError] = useState<string | null>(null)
  const [step, setStep] = useState<Step>(restored ? 'finish' : 'capture')
  const [picked, setPicked] = useState<number[]>(restored?.picked ?? [])
  const [design, setDesign] = useState<StripDesign>(restored ? { ...defaultDesign, ...restored.design } : defaultDesign)

  const cameraReady = camera === 'ready'
  const isCountdown = state.phase === 'countdown'
  const isReview = state.phase === 'review'
  const isPicking = step === 'capture' && isReview
  const showStage = step === 'capture' && !isReview

  const { images, ready: imagesReady } = useImages(
    step === 'capture' ? [] : picked.map((i) => state.shots[i]).filter(Boolean),
  )

  useEffect(() => {
    if (restored) clearSession()
  }, [restored])

  // Countdown ng bawat kuha. Pagdating sa 0, kinukuha ang frame.
  useEffect(() => {
    if (state.phase !== 'countdown') return
    if (state.count > 0) {
      const timer = window.setTimeout(() => dispatch({ type: 'tick' }), 1000)
      return () => window.clearTimeout(timer)
    }
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    const frame = captureFrame(video, canvas)
    flash(flashRef.current)
    if (soundOn) playShutter()
    dispatch({ type: 'shot', dataUrl: frame.dataUrl, good: frame.good })
  }, [state.phase, state.count, videoRef, soundOn])

  // Login is only needed to save, download, or share. Hold everything, sign in, then come back here.
  const requireLogin = () => {
    if (!saveSession({ shots: state.shots, picked, design })) {
      setHoldError('Your strip is too large to hold while you sign in. Remove some stickers or drawings and try again.')
      return
    }
    navigate(`/login?next=${encodeURIComponent('/booth')}`)
  }

  const startOver = () => {
    dispatch({ type: 'retakeAll' })
    setPicked([])
    setStep('capture')
  }

  const posePrompt = POSES[state.shots.length % POSES.length]

  return (
    <div className="booth">
      <header className="booth-header">
        <a className="booth-brand" href="/" aria-label="Kike Photobooth, back to home">
          <span className="booth-brand-mark">kike.</span>
          <span className="booth-brand-sub">photobooth</span>
        </a>
        <a className="booth-back" href="/">← Back to home</a>
        <AccountMenu />
      </header>

      <main className={`booth-main${step === 'capture' ? '' : ' is-wide'}`}>
        {/* Nananatili sa DOM ang camera kahit nakatago sa review, para hindi mawala ang stream */}
        <section className="booth-stage" aria-label="Camera" hidden={!showStage}>
          <video
            ref={videoRef}
            className={`booth-video${cameraReady ? ' is-ready' : ''}`}
            playsInline
            muted
            autoPlay
          />

          {cameraReady && (
            <svg className="booth-guide" viewBox="0 0 100 75" preserveAspectRatio="none" aria-hidden="true">
              <g fill="none" stroke="rgba(255, 255, 255, 0.8)" strokeWidth="0.5" strokeDasharray="2 1.5">
                <ellipse cx="36" cy="30" rx="10" ry="13" />
                <ellipse cx="64" cy="30" rx="10" ry="13" />
                <path d="M16 75 Q 36 48 50 50 Q 64 48 84 75" />
              </g>
            </svg>
          )}

          <div ref={flashRef} className="booth-flash" aria-hidden="true" />

          {!cameraReady && (
            <p className="booth-camera-msg" role="status">
              {camera === 'starting' ? 'Starting camera...' : CAMERA_MESSAGES[camera]}
            </p>
          )}

          {cameraReady && isCountdown && (
            <div className="booth-countdown" aria-live="assertive">
              <span className="booth-count">{state.count > 0 ? state.count : 'Smile!'}</span>
              {state.poseOn && (
                <span className="booth-pose">
                  {state.replaceIndex !== null
                    ? `Retaking shot ${state.replaceIndex + 1}`
                    : `Shot ${state.shots.length + 1} of ${state.total}: ${posePrompt}`}
                </span>
              )}
            </div>
          )}
        </section>

        {state.phase === 'idle' && (
          <section className="booth-setup" aria-label="Booth settings">
            <p className="booth-lead">
              Pick your settings, then press Start. Everything stays in this browser. You only sign in when you save, download, or share.
            </p>

            <fieldset className="booth-options">
              <legend>Number of shots</legend>
              {SHOT_COUNTS.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`booth-opt${state.total === n ? ' is-on' : ''}`}
                  aria-pressed={state.total === n}
                  onClick={() => dispatch({ type: 'setTotal', total: n })}
                >
                  {n}
                </button>
              ))}
            </fieldset>

            <fieldset className="booth-options">
              <legend>Countdown</legend>
              {DELAY_OPTIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`booth-opt${state.delay === d ? ' is-on' : ''}`}
                  aria-pressed={state.delay === d}
                  onClick={() => dispatch({ type: 'setDelay', delay: d })}
                >
                  {d}s
                </button>
              ))}
            </fieldset>

            <label className="booth-toggle">
              <input type="checkbox" checked={state.poseOn} onChange={() => dispatch({ type: 'togglePose' })} />
              Show pose prompts
            </label>

            <label className="booth-toggle">
              <input type="checkbox" checked={soundOn} onChange={() => setSoundOn((on) => !on)} />
              Shutter sound
            </label>

            <button
              className="btn btn-primary booth-start"
              type="button"
              onClick={() => dispatch({ type: 'start' })}
              disabled={!cameraReady}
            >
              Start
            </button>
          </section>
        )}

        {isCountdown && (
          <div className="booth-actions">
            <button
              className="booth-secondary"
              type="button"
              onClick={() => dispatch({ type: state.replaceIndex !== null ? 'cancelRetake' : 'retakeAll' })}
            >
              Cancel
            </button>
          </div>
        )}

        {state.notice && (
          <p className="booth-notice" role="status">
            {state.notice}
          </p>
        )}

        {isPicking && (
          <PickStep
            shots={state.shots}
            picked={picked}
            onChange={setPicked}
            onRetakeOne={(index) => dispatch({ type: 'retakeOne', index })}
            onRetakeAll={startOver}
            onContinue={() => setStep('edit')}
          />
        )}

        {step === 'edit' && !imagesReady && <p className="booth-notice">Loading your photos...</p>}
        {step === 'edit' && imagesReady && (
          <EditorStep
            images={images}
            design={design}
            onDesign={(update) => setDesign(update)}
            onBack={() => setStep('capture')}
            onDone={() => setStep('finish')}
          />
        )}

        {step === 'finish' && !imagesReady && <p className="booth-notice">Loading your photos...</p>}
        {step === 'finish' && imagesReady && (
          <FinishStep
            images={images}
            design={design}
            signedIn={authStatus === 'signed-in'}
            onRequireLogin={requireLogin}
            onBack={() => setStep('edit')}
            onNew={() => {
              setDesign(defaultDesign)
              startOver()
            }}
          />
        )}

        {holdError && (
          <p className="booth-error" role="alert">
            {holdError}
          </p>
        )}

        {/* Hindi nakikita ng user, pero kailangan para sa pagkuha ng kuha */}
        <canvas ref={canvasRef} hidden />
      </main>
    </div>
  )
}
