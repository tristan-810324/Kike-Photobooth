import { useState } from 'react'
import { MAX_PICKS } from './design'

interface Props {
  shots: string[]
  picked: number[]
  onChange: (picked: number[]) => void
  onRetakeOne: (index: number) => void
  onRetakeAll: () => void
  onContinue: () => void
}

// Choose up to four of the shots. The order you tap is the order on the strip.
export default function PickStep({ shots, picked, onChange, onRetakeOne, onRetakeAll, onContinue }: Props) {
  // Set when Continue is pressed with nothing picked, so the message can say what to do
  const [attempted, setAttempted] = useState(false)

  const empty = picked.length === 0
  const full = picked.length >= MAX_PICKS

  const toggle = (index: number) => {
    if (picked.includes(index)) {
      onChange(picked.filter((i) => i !== index))
    } else if (!full) {
      onChange([...picked, index])
      setAttempted(false)
    }
  }

  // The button stays pressable, so pressing it with nothing picked explains why it can't go on
  const handleContinue = () => {
    if (empty) {
      setAttempted(true)
      return
    }
    onContinue()
  }

  let status: string
  if (empty) {
    status = attempted
      ? 'Pick at least 1 photo first. Tap a photo above to choose it.'
      : `Pick 1 to ${MAX_PICKS} photos to continue.`
  } else if (full) {
    status = `${MAX_PICKS} of ${MAX_PICKS} picked. Tap a picked photo to swap it for another.`
  } else {
    status = `${picked.length} of ${MAX_PICKS} picked.`
  }

  return (
    <section className="pick" aria-label="Pick your photos">
      <h1 className="booth-title">
        Pick your best.
        <em>Up to four.</em>
      </h1>
      <p className="pick-help">
        Tap the photos you like. The order you tap is the order on the strip.
      </p>

      <ul className="pick-grid">
        {shots.map((src, i) => {
          const order = picked.indexOf(i)
          const isPicked = order !== -1
          return (
            <li key={i} className={`pick-item${isPicked ? ' is-picked' : ''}`}>
              <button
                type="button"
                className="pick-photo"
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
                Retake this one
              </button>
            </li>
          )
        })}
      </ul>

      <p className={empty && attempted ? 'booth-error' : 'booth-notice'} role="status">
        {status}
      </p>

      <div className="booth-actions pick-actions">
        <button className="booth-secondary" type="button" onClick={onRetakeAll}>
          Start over
        </button>
        <button className="btn btn-primary" type="button" aria-disabled={empty} onClick={handleContinue}>
          Continue to editor
        </button>
      </div>
    </section>
  )
}
