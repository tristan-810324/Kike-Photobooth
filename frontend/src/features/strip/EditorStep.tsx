import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import {
  FILTERS,
  KEKI_STICKERS,
  PRESETS,
  framesFor,
  newId,
  type PlacedItem,
  type StripDesign,
  type StripPreset,
} from './design'
import { photoLayoutById } from './layouts'
import { geometry, itemHitRadius, loadFrameArt, loadKekiStickers, renderStrip } from './render'

type Tool = 'style' | 'stickers'

const TOOLS: { id: Tool; label: string }[] = [
  { id: 'style', label: 'Style' },
  { id: 'stickers', label: 'Stickers' },
]

const MAX_ITEMS = 30

interface Props {
  images: HTMLImageElement[]
  design: StripDesign
  onDesign: (update: (d: StripDesign) => StripDesign) => void
  onBack: () => void
  onDone: () => void
}

export default function EditorStep({ images, design, onDesign, onBack, onDone }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef(0)
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null)

  const [tool, setTool] = useState<Tool>('style')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // Artwork frames load after the first render, so this makes the preview draw again once they are here
  const [artVersion, setArtVersion] = useState(0)
  useEffect(() => {
    let live = true
    const frame = framesFor(design.layout).find((f) => f.id === design.frameId)
    if (frame) {
      void loadFrameArt(frame).then(() => {
        if (live) setArtVersion((v) => v + 1)
      })
    }
    return () => {
      live = false
    }
  }, [design.frameId, design.layout])

  // Keki stickers load once; the preview draws again when they are here
  useEffect(() => {
    let live = true
    void loadKekiStickers().then(() => {
      if (live) setArtVersion((v) => v + 1)
    })
    return () => {
      live = false
    }
  }, [])

  // One render per animation frame, so dragging stays smooth
  useEffect(() => {
    cancelAnimationFrame(frameRef.current)
    frameRef.current = requestAnimationFrame(() => {
      if (canvasRef.current) renderStrip(canvasRef.current, images, design)
    })
    return () => cancelAnimationFrame(frameRef.current)
  }, [images, design, artVersion])

  const geo = geometry(design.layout, images.length, design.frameId)
  const selected = design.items.find((i) => i.id === selectedId) ?? null
  const canMove = tool === 'stickers'

  // The first photo is used for the filter and frame thumbnails, so each choice is seen on a real shot
  const thumb = images[0]?.src
  const layoutLabel = photoLayoutById(design.layout)?.label

  const addItem = (item: Omit<PlacedItem, 'id' | 'x' | 'y'>) => {
    if (design.items.length >= MAX_ITEMS) return
    const jitter = () => 0.5 + (Math.random() - 0.5) * 0.2
    const placed: PlacedItem = { ...item, id: newId(), x: jitter(), y: jitter() }
    onDesign((d) => ({ ...d, items: [...d.items, placed] }))
    setSelectedId(placed.id)
  }

  // A preset replaces the frame, filter, caption, date and stickers. Photos and the back note stay.
  // Preset stickers sit in the footer, beside the brand mark. The spot is worked out from the layout's
  // footer, so it lands in the same place whichever layout is chosen.
  const applyPreset = (p: StripPreset) => {
    setSelectedId(null)
    const g = geometry(design.layout, images.length, p.frameId)
    const footerMid = (g.footerY + g.footerH / 2) / g.height
    const spots = {
      'footer-left': { x: 0.17, y: footerMid },
      'footer-right': { x: 0.83, y: footerMid },
    }
    onDesign((d) => ({
      ...d,
      frameId: p.frameId,
      filter: p.filter,
      caption: p.caption,
      showDate: p.showDate,
      items: p.stickers.map((s) => ({
        id: newId(),
        kind: 'image',
        value: s.src,
        x: spots[s.spot].x,
        y: spots[s.spot].y,
        // Smaller on wide layouts, so a sticker never runs past the footer
        size: Math.min(0.15, (g.footerH * 0.8) / g.width),
        font: '',
        color: '',
      })),
    }))
  }

  const updateItem = (id: string, patch: Partial<PlacedItem>) =>
    onDesign((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }))

  const removeItem = (id: string) => {
    onDesign((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) }))
    setSelectedId(null)
  }

  const toPoint = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height, rect }
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const { x, y, rect } = toPoint(e)
    if (!canMove) return
    // The topmost item under the finger
    for (let i = design.items.length - 1; i >= 0; i--) {
      const item = design.items[i]
      const dist = Math.hypot((item.x - x) * rect.width, (item.y - y) * rect.height)
      if (dist <= itemHitRadius(item.size, rect.width)) {
        e.currentTarget.setPointerCapture(e.pointerId)
        dragRef.current = { id: item.id, dx: item.x - x, dy: item.y - y }
        setSelectedId(item.id)
        return
      }
    }
    setSelectedId(null)
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return
    const { x, y } = toPoint(e)
    const { id, dx, dy } = dragRef.current
    updateItem(id, { x: Math.min(1, Math.max(0, x + dx)), y: Math.min(1, Math.max(0, y + dy)) })
  }

  const endPointer = () => {
    dragRef.current = null
  }

  return (
    <section className="editor" aria-label="Edit your strip">
      <div className="editor-preview">
        <header className="editor-card-head">
          <h2 className="editor-card-title">Live preview</h2>
          {layoutLabel && <span className="editor-card-meta">{layoutLabel}</span>}
        </header>

        <div className="editor-stage">
          <div className="editor-canvas-wrap" style={{ aspectRatio: `${geo.width} / ${geo.height}`, ['--ratio' as string]: geo.width / geo.height }}>
            <canvas
              ref={canvasRef}
              className={`editor-canvas${canMove ? ' is-move' : ''}`}
              aria-label="Strip preview"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endPointer}
              onPointerCancel={endPointer}
            />
            {selected && canMove && (
              <span
                className="editor-selection"
                style={{
                  left: `${selected.x * 100}%`,
                  top: `${selected.y * 100}%`,
                  width: `${selected.size * 100 * 1.3}%`,
                  aspectRatio: '1',
                }}
              />
            )}
          </div>
        </div>

        <div className="editor-mascot-row">
          <img className="editor-mascot" src="/images/keki-editor-real-gestures.webp" alt="" aria-hidden="true" />
        </div>
      </div>

      <div className="editor-panel">
        <div className="editor-tabs" role="tablist" aria-label="Editing tools">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tool === t.id}
              className={`editor-tab${tool === t.id ? ' is-on' : ''}`}
              onClick={() => setTool(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="editor-tools" role="tabpanel">
          {tool === 'style' && (
            <>
              {/* Layout is picked before the booth, so it is not changed here */}
              <fieldset className="editor-group">
                <legend>Filters</legend>
                <div className="editor-filters">
                  {FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`editor-option${design.filter === f.id ? ' is-on' : ''}`}
                      aria-pressed={design.filter === f.id}
                      onClick={() => onDesign((d) => ({ ...d, filter: f.id }))}
                    >
                      <span className="editor-thumb" data-filter={f.id}>
                        {thumb && <img src={thumb} alt="" />}
                      </span>
                      <span className="editor-option-label">{f.label}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="editor-group">
                <legend>Frames</legend>
                <div className="editor-frames">
                  {framesFor(design.layout).map((f) => {
                    const on = design.frameId === f.id
                    return (
                      <button
                        key={f.id}
                        type="button"
                        className={`editor-option editor-frame${on ? ' is-on' : ''}`}
                        style={{ ['--frame-top' as string]: f.bg[0], ['--frame-bottom' as string]: f.bg[1] }}
                        aria-pressed={on}
                        aria-label={`${f.label} frame`}
                        onClick={() => onDesign((d) => ({ ...d, frameId: f.id }))}
                      >
                        {f.art ? (
                          // Artwork frames show the real photos through their windows
                          <span className="editor-frame-thumb is-art" style={{ ['--art-aspect' as string]: f.art.aspect }}>
                            {f.art.slots.map(([x, y, w, h], i) =>
                              images[i] ? (
                                <img
                                  key={i}
                                  className="editor-art-photo"
                                  src={images[i].src}
                                  alt=""
                                  style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }}
                                />
                              ) : null,
                            )}
                            <img className="editor-art-overlay" src={f.art.src} alt="" />
                            {on && (
                              <span className="editor-check" aria-hidden="true">
                                ✓
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="editor-frame-thumb">
                            {thumb && <img src={thumb} alt="" />}
                            {on && (
                              <span className="editor-check" aria-hidden="true">
                                ✓
                              </span>
                            )}
                          </span>
                        )}
                        <span className="editor-option-label">{f.label}</span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            </>
          )}

          {tool === 'stickers' && (
            <>
              <fieldset className="editor-group">
                <legend>Start from a look</legend>
                <div className="editor-presets">
                  {PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="editor-preset"
                      style={{ ['--preset-color' as string]: p.swatch }}
                      aria-label={`Use the ${p.label} look`}
                      onClick={() => applyPreset(p)}
                    >
                      <span className="editor-preset-art" aria-hidden="true" />
                      <span className="editor-preset-label">{p.label}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="editor-group">
                <legend>Keki</legend>
                <div className="editor-stickers">
                  {KEKI_STICKERS.map((s) => (
                    <button
                      key={s.src}
                      type="button"
                      className="editor-sticker"
                      aria-label={`Add ${s.label} sticker`}
                      onClick={() => addItem({ kind: 'image', value: s.src, size: 0.22, font: '', color: '' })}
                    >
                      <img className="editor-sticker-img" src={s.src} alt="" />
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}

        </div>

        {selected && canMove && (
          <div className="editor-selected" role="group" aria-label="Selected item">
            <label>
              Size
              <input
                type="range"
                min={0.04}
                max={0.5}
                step={0.01}
                value={selected.size}
                onChange={(e) => updateItem(selected.id, { size: Number(e.target.value) })}
              />
            </label>
            <button type="button" className="booth-secondary" onClick={() => removeItem(selected.id)}>
              Remove
            </button>
          </div>
        )}
      </div>

      <div className="booth-actions editor-actions">
        <button className="booth-secondary" type="button" onClick={onBack}>
          Back to photos
        </button>
        <button className="btn btn-primary" type="button" onClick={onDone}>
          Finish
        </button>
      </div>
    </section>
  )
}
