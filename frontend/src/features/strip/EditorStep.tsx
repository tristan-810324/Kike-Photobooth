import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import {
  DOODLE_COLORS,
  FILTERS,
  FONTS,
  FRAMES,
  LAYOUTS,
  MAX_CAPTION,
  STICKERS,
  earliestUnlockDate,
  newId,
  type PlacedItem,
  type StripDesign,
} from './design'
import { geometry, itemHitRadius, renderStrip } from './render'

type Tool = 'style' | 'stickers' | 'text' | 'draw' | 'details'

const TOOLS: { id: Tool; label: string }[] = [
  { id: 'style', label: 'Style' },
  { id: 'stickers', label: 'Stickers' },
  { id: 'text', label: 'Text' },
  { id: 'draw', label: 'Draw' },
  { id: 'details', label: 'Details' },
]

const BRUSH_SIZES = [
  { label: 'Thin', size: 0.008 },
  { label: 'Medium', size: 0.016 },
  { label: 'Thick', size: 0.03 },
]

const MAX_ITEMS = 30
const MAX_STROKES = 200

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
  const drawingRef = useRef(false)

  const [tool, setTool] = useState<Tool>('style')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [brushColor, setBrushColor] = useState(DOODLE_COLORS[0])
  const [brushSize, setBrushSize] = useState(BRUSH_SIZES[1].size)
  const [textValue, setTextValue] = useState('')
  const [textFont, setTextFont] = useState(FONTS[0].id)
  const [textColor, setTextColor] = useState('#8a1028')

  // One render per animation frame, so dragging and drawing stay smooth
  useEffect(() => {
    cancelAnimationFrame(frameRef.current)
    frameRef.current = requestAnimationFrame(() => {
      if (canvasRef.current) renderStrip(canvasRef.current, images, design)
    })
    return () => cancelAnimationFrame(frameRef.current)
  }, [images, design])

  const geo = geometry(design.layout, images.length)
  const selected = design.items.find((i) => i.id === selectedId) ?? null
  const canMove = tool === 'stickers' || tool === 'text'

  const addItem = (item: Omit<PlacedItem, 'id' | 'x' | 'y'>) => {
    if (design.items.length >= MAX_ITEMS) return
    const jitter = () => 0.5 + (Math.random() - 0.5) * 0.2
    const placed: PlacedItem = { ...item, id: newId(), x: jitter(), y: jitter() }
    onDesign((d) => ({ ...d, items: [...d.items, placed] }))
    setSelectedId(placed.id)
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
    if (tool === 'draw') {
      if (design.strokes.length >= MAX_STROKES) return
      e.currentTarget.setPointerCapture(e.pointerId)
      drawingRef.current = true
      onDesign((d) => ({ ...d, strokes: [...d.strokes, { color: brushColor, size: brushSize, points: [[x, y]] }] }))
      return
    }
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
    const { x, y } = toPoint(e)
    if (drawingRef.current) {
      onDesign((d) => {
        const strokes = d.strokes.slice()
        const last = strokes[strokes.length - 1]
        if (!last) return d
        strokes[strokes.length - 1] = { ...last, points: [...last.points, [x, y]] }
        return { ...d, strokes }
      })
    } else if (dragRef.current) {
      const { id, dx, dy } = dragRef.current
      updateItem(id, { x: Math.min(1, Math.max(0, x + dx)), y: Math.min(1, Math.max(0, y + dy)) })
    }
  }

  const endPointer = () => {
    drawingRef.current = false
    dragRef.current = null
  }

  const tomorrow = earliestUnlockDate()

  return (
    <section className="editor" aria-label="Edit your strip">
      <div className="editor-preview">
        <div className="editor-canvas-wrap" style={{ aspectRatio: `${geo.width} / ${geo.height}`, ['--ratio' as string]: geo.width / geo.height }}>
          <canvas
            ref={canvasRef}
            className={`editor-canvas${tool === 'draw' ? ' is-draw' : ''}${canMove ? ' is-move' : ''}`}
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
              <fieldset className="editor-group">
                <legend>Layout</legend>
                <div className="editor-chips">
                  {LAYOUTS.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      className={`booth-opt${design.layout === l.id ? ' is-on' : ''}`}
                      aria-pressed={design.layout === l.id}
                      onClick={() => onDesign((d) => ({ ...d, layout: l.id }))}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="editor-group">
                <legend>Filter</legend>
                <div className="editor-chips">
                  {FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`booth-opt${design.filter === f.id ? ' is-on' : ''}`}
                      aria-pressed={design.filter === f.id}
                      onClick={() => onDesign((d) => ({ ...d, filter: f.id }))}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="editor-group">
                <legend>Frame</legend>
                <div className="editor-frames">
                  {FRAMES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`editor-frame${design.frameId === f.id ? ' is-on' : ''}`}
                      aria-pressed={design.frameId === f.id}
                      aria-label={`${f.label} frame`}
                      onClick={() => onDesign((d) => ({ ...d, frameId: f.id }))}
                    >
                      <span className="editor-frame-swatch" style={{ background: f.swatch }} />
                      <span>{f.label}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {tool === 'stickers' && (
            <fieldset className="editor-group">
              <legend>Tap a sticker to add it, then drag it on the strip</legend>
              <div className="editor-stickers">
                {STICKERS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="editor-sticker"
                    aria-label={`Add sticker ${s}`}
                    onClick={() => addItem({ kind: 'sticker', value: s, size: 0.16, font: '', color: '' })}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {tool === 'text' && (
            <fieldset className="editor-group">
              <legend>Add text, then drag it on the strip</legend>
              <input
                className="editor-input"
                type="text"
                value={textValue}
                maxLength={30}
                placeholder="Type something"
                aria-label="Text to add"
                onChange={(e) => setTextValue(e.target.value)}
              />
              <div className="editor-chips">
                {FONTS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`booth-opt${textFont === f.id ? ' is-on' : ''}`}
                    style={{ fontFamily: f.css }}
                    aria-pressed={textFont === f.id}
                    onClick={() => setTextFont(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="editor-colors" role="group" aria-label="Text color">
                {DOODLE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`editor-color${textColor === c ? ' is-on' : ''}`}
                    style={{ background: c }}
                    aria-label={`Color ${c}`}
                    aria-pressed={textColor === c}
                    onClick={() => setTextColor(c)}
                  />
                ))}
              </div>
              <button
                type="button"
                className="booth-secondary"
                disabled={!textValue.trim()}
                onClick={() => {
                  addItem({ kind: 'text', value: textValue.trim(), size: 0.09, font: textFont, color: textColor })
                  setTextValue('')
                }}
              >
                Add text
              </button>
            </fieldset>
          )}

          {tool === 'draw' && (
            <fieldset className="editor-group">
              <legend>Draw on the strip with your finger or mouse</legend>
              <div className="editor-colors" role="group" aria-label="Brush color">
                {DOODLE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`editor-color${brushColor === c ? ' is-on' : ''}`}
                    style={{ background: c }}
                    aria-label={`Color ${c}`}
                    aria-pressed={brushColor === c}
                    onClick={() => setBrushColor(c)}
                  />
                ))}
              </div>
              <div className="editor-chips">
                {BRUSH_SIZES.map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    className={`booth-opt${brushSize === b.size ? ' is-on' : ''}`}
                    aria-pressed={brushSize === b.size}
                    onClick={() => setBrushSize(b.size)}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
              <div className="editor-chips">
                <button
                  type="button"
                  className="booth-secondary"
                  disabled={design.strokes.length === 0}
                  onClick={() => onDesign((d) => ({ ...d, strokes: d.strokes.slice(0, -1) }))}
                >
                  Undo
                </button>
                <button
                  type="button"
                  className="booth-secondary"
                  disabled={design.strokes.length === 0}
                  onClick={() => onDesign((d) => ({ ...d, strokes: [] }))}
                >
                  Clear drawing
                </button>
              </div>
            </fieldset>
          )}

          {tool === 'details' && (
            <>
              <fieldset className="editor-group">
                <legend>Front of the strip</legend>
                <input
                  className="editor-input"
                  type="text"
                  value={design.caption}
                  maxLength={MAX_CAPTION}
                  placeholder="Caption (optional)"
                  aria-label="Caption"
                  onChange={(e) => onDesign((d) => ({ ...d, caption: e.target.value }))}
                />
                <label className="booth-toggle">
                  <input
                    type="checkbox"
                    checked={design.showDate}
                    onChange={(e) => onDesign((d) => ({ ...d, showDate: e.target.checked }))}
                  />
                  Show today's date
                </label>
              </fieldset>

              <fieldset className="editor-group">
                <legend>Back of the strip</legend>
                <textarea
                  className="editor-input"
                  rows={3}
                  maxLength={500}
                  value={design.backNote}
                  placeholder="A note for your future self (optional)"
                  aria-label="Back of the strip note"
                  onChange={(e) => onDesign((d) => ({ ...d, backNote: e.target.value }))}
                />
                <input
                  className="editor-input"
                  type="text"
                  maxLength={120}
                  value={design.backSong}
                  placeholder="Song of the day (optional)"
                  aria-label="Song of the day"
                  onChange={(e) => onDesign((d) => ({ ...d, backSong: e.target.value }))}
                />
                <input
                  className="editor-input"
                  type="text"
                  maxLength={120}
                  value={design.backPlace}
                  placeholder="Where were you? (optional)"
                  aria-label="Place"
                  onChange={(e) => onDesign((d) => ({ ...d, backPlace: e.target.value }))}
                />
              </fieldset>

              <fieldset className="editor-group">
                <legend>Time capsule</legend>
                <label className="booth-toggle">
                  <input
                    type="checkbox"
                    checked={design.unlockDate !== ''}
                    onChange={(e) => onDesign((d) => ({ ...d, unlockDate: e.target.checked ? tomorrow : '' }))}
                  />
                  Lock this strip until a future date
                </label>
                {design.unlockDate !== '' && (
                  <>
                    <input
                      className="editor-input"
                      type="date"
                      min={tomorrow}
                      value={design.unlockDate}
                      aria-label="Unlock date"
                      onChange={(e) => onDesign((d) => ({ ...d, unlockDate: e.target.value }))}
                    />
                    <p className="editor-hint">
                      Once saved, the strip stays hidden, even from you, until that day. You will not be able to
                      peek or share it early.
                    </p>
                  </>
                )}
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
