import { useEffect, useReducer, useRef, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router'
import AccountMenu from '../../features/auth/AccountMenu'
import { useAuth } from '../../features/auth/authContext'
import {
  DELAY_OPTIONS,
  POSES,
  boothReducer,
  initialBoothState,
} from '../../features/booth/boothMachine'
import { captureFrame } from '../../features/booth/captureFrame'
import { flash, playShutter } from '../../features/booth/feedback'
import { useCamera, type CameraStatus } from '../../features/booth/useCamera'
import {
  defaultDesign,
  picksFor,
  shotsFor,
  type StripDesign,
} from '../../features/strip/design'
import { PHOTO_LAYOUTS, cameraAspect, photoLayoutById, type LayoutCategory, type PhotoLayoutId } from '../../features/strip/layouts'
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

// Mascots on the capture screen. Drop a new file in public/images and change the name here.
const HERO_MASCOT = '/images/Booth_Photographer_Keki_Animated (2).webp'
const START_MASCOT = '/images/Booth_Photographer_Keki_Animated (1).webp'
const KEEPSAKE_MASCOT = '/images/Choose_Frame_Keki_Animated.webp'

// Filter tabs on the layout picker. Double photo is landscape-shaped, so it shows under Landscape.
const LAYOUT_TABS: { id: LayoutCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All layouts' },
  { id: 'strip', label: 'Photo strips' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'landscape', label: 'Landscape' },
  { id: 'collage', label: 'Collage' },
]

// How many shots the booth takes for a layout: its photos plus the spare ones
const shotsForLayout = (id: PhotoLayoutId) => shotsFor(photoLayoutById(id)?.photos ?? 4)

type Step = 'capture' | 'edit' | 'finish'

function MirrorIcon() {
  return (
    <svg className="booth-mirror-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v18" strokeDasharray="2 3" />
      <path d="M9 7 3.5 17H9z" />
      <path d="M15 7l5.5 10H15z" />
    </svg>
  )
}

function CameraIcon() {
  return (
    <svg className="booth-start-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.2-2h5.6L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
      <circle cx="12" cy="13" r="3.6" />
    </svg>
  )
}

// Progress across the top: Layout, Capture, Select, Edit
const STEP_LABELS = ['Layout', 'Capture', 'Select', 'Edit'] as const

function BoothSteps({ current }: { current: number }) {
  return (
    <ol className="booth-steps" aria-label="Progress">
      {STEP_LABELS.map((label, i) => (
        <li
          key={label}
          className={`booth-step${i < current ? ' is-done' : ''}${i === current ? ' is-now' : ''}`}
          aria-current={i === current ? 'step' : undefined}
        >
          <span className="booth-step-dot" aria-hidden="true" />
          <span className="booth-step-label">{label}</span>
        </li>
      ))}
    </ol>
  )
}

export default function BoothPage() {
  const { status: authStatus, refresh: refreshSession } = useAuth()
  const navigate = useNavigate()
  // Coming back from login: the whole unsaved strip is restored from the session (D20)
  const [restored] = useState(peekSession)
  // The layout is picked first, and the camera only starts after that
  const [layoutChosen, setLayoutChosen] = useState(restored !== null)
  const [pendingLayout, setPendingLayout] = useState<PhotoLayoutId>('4-photo-strip')
  const [layoutTab, setLayoutTab] = useState<LayoutCategory | 'all'>('all')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)
  const [soundOn, setSoundOn] = useState(true)
  const [mirror, setMirror] = useState(true)
  const [state, dispatch] = useReducer(boothReducer, restored, (session) =>
    session
      ? { ...initialBoothState, phase: 'review' as const, shots: session.shots, total: session.shots.length }
      : initialBoothState,
  )
  const [holdError, setHoldError] = useState<string | null>(null)
  const [step, setStep] = useState<Step>(restored ? 'finish' : 'capture')
  const [picked, setPicked] = useState<number[]>(restored?.picked ?? [])
  const [design, setDesign] = useState<StripDesign>(restored ? { ...defaultDesign, ...restored.design } : defaultDesign)
  const pickCount = picksFor(design.layout)
  // Ang camera ay sumusunod sa papel ng napiling layout (portrait o landscape)
  const shotAspect = cameraAspect(photoLayoutById(design.layout))
  const { videoRef, status: camera } = useCamera(layoutChosen, shotAspect)

  // Continue on the picker: save the layout and set how many shots the booth takes
  const chooseLayout = () => {
    setDesign((d) => ({ ...d, layout: pendingLayout }))
    dispatch({ type: 'setTotal', total: shotsForLayout(pendingLayout) })
    setLayoutChosen(true)
  }

  const cameraReady = camera === 'ready'
  const isCountdown = state.phase === 'countdown'
  const isReview = state.phase === 'review'
  const isPicking = step === 'capture' && isReview
  const showStage = step === 'capture' && !isReview
  const showPicker = showStage && !layoutChosen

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
    const frame = captureFrame(video, canvas, mirror)
    flash(flashRef.current)
    if (soundOn) playShutter()
    dispatch({ type: 'shot', dataUrl: frame.dataUrl, good: frame.good })
  }, [state.phase, state.count, videoRef, soundOn, mirror])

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
  const cameraLabel = camera === 'ready' ? 'Camera ready' : camera === 'starting' ? 'Starting camera...' : 'Camera unavailable'
  const cameraTone = camera === 'ready' ? 'ok' : camera === 'starting' ? 'wait' : 'bad'
  const currentShot = state.replaceIndex ?? state.shots.length

  return (
    <div className="booth">
      <header className="booth-header">
        <a className="booth-brand" href="/" aria-label="Kike Photobooth, back to home">
          <span className="booth-brand-mark">kike.</span>
          <span className="booth-brand-sub">photobooth</span>
        </a>
        <span className="booth-header-rule" aria-hidden="true" />
        <a className="booth-back" href="/">← Back to home</a>
        <AccountMenu />
      </header>

      <main className={`booth-main${showStage ? '' : ' is-wide'}`}>
        <BoothSteps current={showPicker ? 0 : isPicking ? 2 : step === 'capture' ? 1 : 3} />

        {/* Nananatili sa DOM ang camera kahit nakatago sa review, para hindi mawala ang stream */}
        {showPicker && (
          <section className="keepsake" aria-label="Choose a layout">
            <div className="keepsake-hero">
              <img className="keepsake-mascot" src={KEEPSAKE_MASCOT} alt="" width={560} height={460} />
              <div>
                <h1 className="keepsake-title">
                  Choose your <em>little keepsake.</em>
                </h1>
                <p className="keepsake-sub">Pick the layout that feels like you.</p>
              </div>
            </div>

            <div className="keepsake-tabs">
              {LAYOUT_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`booth-chip${layoutTab === t.id ? ' is-on' : ''}`}
                  aria-pressed={layoutTab === t.id}
                  onClick={() => setLayoutTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <ul className="keepsake-grid">
              {PHOTO_LAYOUTS.filter((l) => layoutTab === 'all' || l.category === layoutTab).map((l) => {
                const on = pendingLayout === l.id
                return (
                  <li key={l.id}>
                    <button
                      type="button"
                      className={`keepsake-card${on ? ' is-on' : ''}`}
                      aria-pressed={on}
                      onClick={() => setPendingLayout(l.id)}
                    >
                      <span className="keepsake-preview">
                        <img src={l.poster} alt="" loading="lazy" />
                      </span>
                      <span className="keepsake-name">
                        <span className="keepsake-radio" aria-hidden="true" />
                        {l.label}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>

            <div className="keepsake-bar">
              <p className="keepsake-selected">{photoLayoutById(pendingLayout)?.label} selected</p>
              <button className="btn btn-primary" type="button" onClick={chooseLayout}>
                Continue to photobooth <span className="btn-arrow" aria-hidden="true">→</span>
              </button>
            </div>
          </section>
        )}

        <div className="booth-capture" hidden={!showStage || !layoutChosen}>
          <div className="booth-hero">
            <img className="booth-hero-mascot" src={HERO_MASCOT} alt="" width={480} height={480} />
            <div className="booth-hero-text">
              <h1 className="booth-hero-title">
                Ready, set, <em>smile.</em>
              </h1>
              <p className="booth-hero-sub">
                {isCountdown ? 'Make your next little moment count.' : 'Set up your shots and capture the little moments.'}
              </p>
            </div>
          </div>

          <div className="booth-grid">
            <section className="booth-card booth-camera" aria-label="Camera">
              <div className="booth-camera-bar">
                <p className={`booth-status is-${cameraTone}`}>
                  <span className="booth-status-dot" aria-hidden="true" />
                  {cameraLabel}
                </p>
                <label className="booth-mirror">
                  <MirrorIcon />
                  <span>Mirror</span>
                  <input
                    className="booth-switch"
                    type="checkbox"
                    role="switch"
                    checked={mirror}
                    disabled={isCountdown}
                    onChange={() => setMirror((on) => !on)}
                  />
                </label>
              </div>

              <div className="booth-stage" style={{ '--stage-ratio': shotAspect } as CSSProperties}>
                <video
                  ref={videoRef}
                  className={`booth-video${cameraReady ? ' is-ready' : ''}${mirror ? ' is-mirrored' : ''}`}
                  playsInline
                  muted
                  autoPlay
                />

                {cameraReady && (
                  <>
                    <span className="booth-corner is-tl" aria-hidden="true" />
                    <span className="booth-corner is-tr" aria-hidden="true" />
                    <span className="booth-corner is-bl" aria-hidden="true" />
                    <span className="booth-corner is-br" aria-hidden="true" />
                  </>
                )}

                <div ref={flashRef} className="booth-flash" aria-hidden="true" />

                {!cameraReady && (
                  <p className="booth-camera-msg" role="status">
                    {camera === 'starting' ? 'Starting camera...' : CAMERA_MESSAGES[camera]}
                  </p>
                )}

                {cameraReady && isCountdown && (
                  <div className="booth-countdown" aria-live="assertive">
                    <span className="booth-count-disc">
                      <span className="booth-count">{state.count > 0 ? state.count : 'Smile!'}</span>
                    </span>
                  </div>
                )}
              </div>
            </section>

            {state.phase === 'idle' && (
              <section className="booth-card booth-side" aria-label="Booth settings">
                <h2 className="booth-card-title">Your session</h2>

                <div className="booth-layout-note">
                  <p>
                    <strong>{photoLayoutById(design.layout)?.label ?? 'Layout'}</strong>
                    {' · '}takes {shotsFor(pickCount)} shots, you pick the best {pickCount}.
                  </p>
                  <button className="booth-link" type="button" onClick={() => setLayoutChosen(false)}>
                    Change layout
                  </button>
                </div>

                <fieldset className="booth-field">
                  <legend>Countdown</legend>
                  <div className="booth-chips">
                    {DELAY_OPTIONS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        className={`booth-chip${state.delay === d ? ' is-on' : ''}`}
                        aria-pressed={state.delay === d}
                        onClick={() => dispatch({ type: 'setDelay', delay: d })}
                      >
                        {d}s
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div className="booth-rows">
                  <label className="booth-row">
                    <span>Shutter sound</span>
                    <input
                      className="booth-switch"
                      type="checkbox"
                      role="switch"
                      checked={soundOn}
                      onChange={() => setSoundOn((on) => !on)}
                    />
                  </label>
                </div>

                <div className="booth-start-row">
                  <button
                    className="booth-start"
                    type="button"
                    onClick={() => dispatch({ type: 'start' })}
                    disabled={!cameraReady}
                  >
                    <CameraIcon />
                    Start photobooth
                  </button>
                  <img className="booth-start-mascot" src={START_MASCOT} alt="" width={480} height={480} />
                </div>

                {authStatus === 'signed-out' && (
                  <p className="booth-note">
                    <a className="booth-note-link" href="/login?next=%2Fbooth">
                      Sign in
                    </a>{' '}
                    when you're ready to save, download, or share.
                  </p>
                )}
                {authStatus === 'signed-in' && (
                  <p className="booth-note">You're signed in. Save, download, or share when your strip is ready.</p>
                )}
              </section>
            )}

            {isCountdown && (
              <section className="booth-card booth-side booth-progress" aria-label="Your session">
                <h2 className="booth-card-title">Your session</h2>
                <p className="booth-progress-shot">
                  {state.replaceIndex !== null
                    ? `Retaking shot ${state.replaceIndex + 1}`
                    : `Shot ${state.shots.length + 1} of ${state.total}`}
                </p>

                <div className="booth-bar" role="img" aria-label={`${state.shots.length} of ${state.total} shots taken`}>
                  {Array.from({ length: state.total }, (_, i) => (
                    <span
                      key={i}
                      className={`booth-bar-seg${i < state.shots.length ? ' is-done' : i === currentShot ? ' is-now' : ''}`}
                    />
                  ))}
                </div>

                <ul className="booth-tiles">
                  {Array.from({ length: state.total }, (_, i) => {
                    const shot = state.shots[i]
                    if (shot) {
                      return (
                        <li key={i} className="booth-tile is-taken">
                          <img src={shot} alt={`Shot ${i + 1}`} />
                        </li>
                      )
                    }
                    if (i === currentShot) {
                      return (
                        <li key={i} className="booth-tile is-next" aria-hidden="true">
                          <CameraIcon />
                        </li>
                      )
                    }
                    return <li key={i} className="booth-tile is-empty" aria-hidden="true" />
                  })}
                </ul>

                {state.notice && (
                  <p className="booth-notice" role="status">
                    {state.notice}
                  </p>
                )}

                <div className="booth-pose-card">
                  <img className="booth-pose-mascot" src={START_MASCOT} alt="" width={480} height={480} />
                  <div>
                    <p className="booth-pose-name">{posePrompt}</p>
                    <p className="booth-pose-hint">Relax and let the moment happen.</p>
                  </div>
                </div>

                <button
                  className="booth-secondary booth-cancel"
                  type="button"
                  onClick={() => dispatch({ type: state.replaceIndex !== null ? 'cancelRetake' : 'retakeAll' })}
                >
                  Cancel session
                </button>
              </section>
            )}
          </div>
        </div>

        {isPicking && (
          <PickStep
            shots={state.shots}
            required={pickCount}
            layout={photoLayoutById(design.layout)}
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
            checkSignedIn={refreshSession}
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
