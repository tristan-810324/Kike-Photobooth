import { useState } from 'react'
import type { PhotoLayout } from './layouts'

interface Props {
  shots: string[]
  required: number // photos the chosen layout needs
  layout: PhotoLayout | undefined // the chosen layout, for the frame preview
  picked: number[]
  onChange: (picked: number[]) => void
  onRetakeOne: (index: number) => void
  onRetakeAll: () => void
  onContinue: () => void
}

function RetakeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </svg>
  )
}

// Number of columns and rows in the layout, counted from where its slots start
function gridSize(layout: PhotoLayout): string {
  const cols = new Set(layout.slots.map((s) => s.x.toFixed(2))).size
  const rows = new Set(layout.slots.map((s) => s.y.toFixed(2))).size
  return `${cols} × ${rows}`
}

// Choose exactly the number of photos the layout needs. The order you tap is the order on the strip.
export default function PickStep({ shots, required, layout, picked, onChange, onRetakeOne, onRetakeAll, onContinue }: Props) {
  // Set when Continue is pressed before enough photos are picked, so the message can say what to do
  const [attempted, setAttempted] = useState(false)

  const full = picked.length >= required
  const ready = picked.length === required

  const toggle = (index: number) => {
    if (picked.includes(index)) {
      onChange(picked.filter((i) => i !== index))
    } else if (!full) {
      onChange([...picked, index])
      setAttempted(false)
    }
  }

  // The button stays pressable, so pressing it early explains what to do first
  const handleContinue = () => {
    if (!ready) {
      setAttempted(true)
      return
    }
    onContinue()
  }

  let status: string
  if (ready) {
    status = `${required} of ${required} picked. Tap a picked photo to swap it for another.`
  } else if (attempted) {
    status = `Pick ${required} photos first. You have ${picked.length} so far.`
  } else {
    status = `${picked.length} of ${required} picked. Your layout needs ${required}.`
  }

  return (
    <section className="pick" aria-label="Pick your photos">
      <header className="pick-head">
        <h1 className="pick-title">
          Pick your best. <em>Keep the moment.</em>
        </h1>
        <p className="pick-sub">
          Choose {required} of your {shots.length} photos in the order you want them to appear.
        </p>
      </header>

      <div className="pick-layout">
        <div className="pick-panel">
          <div className="pick-panel-head">
            <h2 className="pick-panel-title">Your captured photos</h2>
            <span className="pick-panel-count">{shots.length} photos</span>
          </div>

          <ul className="pick-grid">
            {shots.map((src, i) => {
              const order = picked.indexOf(i)
              const isPicked = order !== -1
              return (
                <li key={i} className="pick-item">
                  <button
                    type="button"
                    className={`pick-photo${isPicked ? ' is-picked' : ''}`}
                    aria-pressed={isPicked}
                    aria-label={isPicked ? `Shot ${i + 1}, picked as number ${order + 1}` : `Shot ${i + 1}`}
                    disabled={!isPicked && full}
                    onClick={() => toggle(i)}
                  >
                    <img src={src} alt="" />
                    {isPicked ? (
                      <span className="pick-badge">{order + 1}</span>
                    ) : (
                      <span className="pick-check" aria-hidden="true" />
                    )}
                  </button>
                  <button type="button" className="pick-retake" onClick={() => onRetakeOne(i)}>
                    <RetakeIcon />
                    Retake this one
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        <aside className="pick-panel pick-preview" aria-label="Frame preview">
          <h2 className="pick-panel-title">Your frame preview</h2>
          {layout ? (
            <>
              <p className="pick-preview-name">
                {layout.label} · {gridSize(layout)}
              </p>
              <div
                className="pick-paper"
                style={{
                  aspectRatio: `${layout.paper.width} / ${layout.paper.height}`,
                  ['--ratio' as string]: layout.paper.width / layout.paper.height,
                }}
              >
                {layout.slots.map((slot, i) => {
                  const shotIndex = picked[i]
                  return (
                    <div
                      key={i}
                      className="pick-slot"
                      style={{ left: `${slot.x * 100}%`, top: `${slot.y * 100}%`, width: `${slot.width * 100}%`, height: `${slot.height * 100}%` }}
                    >
                      {shotIndex !== undefined && <img src={shots[shotIndex]} alt="" />}
                    </div>
                  )
                })}
              </div>
            </>
          ) : (
            <p className="pick-preview-name">Preview is not available for this layout.</p>
          )}
          <img className="pick-mascot" src="/images/Booth_Photographer_Keki_Animated (2).webp" alt="" width={480} height={480} />
        </aside>
      </div>

      <div className="pick-bar">
        <div className="pick-bar-count">
          <p className="pick-selected">
            {picked.length} of {required} selected
          </p>
          <div className="pick-dots" aria-hidden="true">
            {Array.from({ length: required }, (_, i) => (
              <span key={i} className={i < picked.length ? 'is-on' : ''} />
            ))}
          </div>
          <button className="pick-clear" type="button" onClick={() => onChange([])} disabled={picked.length === 0}>
            Clear selection
          </button>
        </div>

        <p className={!ready && attempted ? 'booth-error pick-status' : 'pick-status'} role="status">
          {status}
        </p>

        <div className="pick-actions">
          <button className="booth-secondary" type="button" onClick={onRetakeAll}>
            Start over
          </button>
          <button className="btn btn-primary" type="button" aria-disabled={!ready} onClick={handleContinue}>
            Continue to editor <span className="btn-arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </section>
  )
}
