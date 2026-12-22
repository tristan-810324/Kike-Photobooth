import { useEffect, useRef, useState } from 'react'

export type CameraStatus = 'starting' | 'ready' | 'denied' | 'no-camera' | 'unsupported' | 'error'

// Binubuksan ang camera ng browser at ibinibigay ang video element para sa preview at pagkuha ng kuha
// Hindi lahat ng browser may camera API (lalo na sa lumang browser o sa http na page)
function cameraSupported(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function'
}

// Iisang request lang ng camera. Sa dev mode, dalawang beses tumatakbo ang effect (StrictMode),
// kaya kung hindi ito binantayan, dalawang beses humihingi ng permiso ang browser.
let streamRequest: Promise<MediaStream> | null = null
let releaseTimer: number | null = null

function openCamera(): Promise<MediaStream> {
  if (!streamRequest) {
    streamRequest = navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      .catch((err: unknown) => {
        streamRequest = null // puwedeng subukan ulit
        throw err
      })
  }
  return streamRequest
}

// Hindi agad pinapatay ang camera kapag nag-unmount. Naghihintay muna ng isang tick,
// para kung agad ulit mag-mount (StrictMode), gamitin pa rin ang parehong stream.
function scheduleRelease() {
  releaseTimer = window.setTimeout(() => {
    releaseTimer = null
    const pending = streamRequest
    streamRequest = null
    pending?.then((s) => s.getTracks().forEach((t) => t.stop()), () => undefined)
  }, 0)
}

function cancelRelease() {
  if (releaseTimer !== null) {
    window.clearTimeout(releaseTimer)
    releaseTimer = null
  }
}

// enabled = false: hindi pa binubuksan ang camera (halimbawa habang nasa layout picker pa ang user)
export function useCamera(enabled = true) {
  const videoRef = useRef<HTMLVideoElement>(null)
  // Kung walang suporta sa camera, alam na agad ito sa simula pa lang (walang setState sa effect)
  const [status, setStatus] = useState<CameraStatus>(() => (cameraSupported() ? 'starting' : 'unsupported'))

  useEffect(() => {
    if (!enabled || !cameraSupported()) return

    cancelRelease()
    let cancelled = false

    openCamera()
      .then((s) => {
        if (cancelled) return
        const video = videoRef.current
        if (video && video.srcObject !== s) {
          video.srcObject = s
          void video.play().catch(() => undefined)
        }
        setStatus('ready')
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const name = err instanceof DOMException ? err.name : ''
        if (name === 'NotAllowedError' || name === 'SecurityError') setStatus('denied')
        else if (name === 'NotFoundError' || name === 'OverconstrainedError') setStatus('no-camera')
        else setStatus('error')
      })

    return () => {
      cancelled = true
      scheduleRelease()
    }
  }, [enabled])

  return { videoRef, status }
}
