import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { getSharedStrip, shareImageUrl } from '../../features/strip/stripsApi'
import '../my-strips/MyStrips.css'

type Load = { state: 'loading' } | { state: 'gone' } | { state: 'ready'; width: number; height: number }

// Public page for a share link. Shows only the strip: no name, no account, no gallery (D21).
export default function SharePage() {
  const { token = '' } = useParams()
  const [load, setLoad] = useState<Load>({ state: 'loading' })

  useEffect(() => {
    let cancelled = false
    getSharedStrip(token)
      .then((s) => !cancelled && setLoad({ state: 'ready', width: s.width, height: s.height }))
      .catch(() => !cancelled && setLoad({ state: 'gone' }))
    return () => {
      cancelled = true
    }
  }, [token])

  return (
    <div className="mystrips">
      <header className="mystrips-header">
        <a className="booth-brand" href="/" aria-label="Kike Photobooth, home">
          <span className="booth-brand-mark">kike.</span>
          <span className="booth-brand-sub">photobooth</span>
        </a>
      </header>

      <main className="mystrips-main share-main">
        {load.state === 'loading' && <p className="booth-notice">Loading...</p>}

        {load.state === 'gone' && (
          <div className="mystrips-empty">
            <h1 className="booth-title">
              This link is no longer available.
              <em>It may have been removed.</em>
            </h1>
            <a className="btn btn-primary" href="/booth">
              Make your own strip
            </a>
          </div>
        )}

        {load.state === 'ready' && (
          <div className="share-view">
            <img
              className="share-image"
              src={shareImageUrl(token)}
              alt="A photo strip made with Kike Photobooth"
              style={{ aspectRatio: `${load.width} / ${load.height}` }}
            />
            <a className="btn btn-primary" href="/booth">
              Make your own strip
            </a>
          </div>
        )}
      </main>
    </div>
  )
}
