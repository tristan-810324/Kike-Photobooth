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

// Portrait na layout = portrait na kuha. Kung landscape ang hinihingi, nagzu-zoom in ang preview sa phone.
function streamConstraints(aspect: number): MediaTrackConstraints {
  // 3:4 ang portrait (hindi 9:16) para mas malapad ang makita at hindi kailangan ng maraming itim na gilid
  return aspect < 1
    ? { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 1280 } }
    : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }
}

function openCamera(aspect: number): Promise<MediaStream> {
  if (!streamRequest) {
    streamRequest = navigator.mediaDevices
      .getUserMedia({ video: streamConstraints(aspect), audio: false })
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
// aspect = hugis ng litrato (width / height) ng napiling layout
export function useCamera(enabled = true, aspect = 16 / 9) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const aspectRef = useRef(aspect)
  // Kung walang suporta sa camera, alam na agad ito sa simula pa lang (walang setState sa effect)
  const [status, setStatus] = useState<CameraStatus>(() => (cameraSupported() ? 'starting' : 'unsupported'))

  // Kapag nagbago ang layout habang bukas ang camera, ina-adjust ang stream nang hindi nire-restart
  useEffect(() => {
    aspectRef.current = aspect
    const stream = videoRef.current?.srcObject
    if (!(stream instanceof MediaStream)) return
    stream.getVideoTracks()[0]?.applyConstraints(streamConstraints(aspect)).catch(() => undefined)
  }, [aspect])

  useEffect(() => {
    if (!enabled || !cameraSupported()) return

    cancelRelease()
    let cancelled = false

    openCamera(aspectRef.current)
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
