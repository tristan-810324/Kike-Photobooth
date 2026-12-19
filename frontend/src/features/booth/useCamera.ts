import { useEffect, useRef, useState } from 'react'

export type CameraStatus = 'starting' | 'ready' | 'denied' | 'no-camera' | 'unsupported' | 'error'

// Binubuksan ang camera ng browser at ibinibigay ang video element para sa preview at pagkuha ng kuha
// Hindi lahat ng browser may camera API (lalo na sa lumang browser o sa http na page)
function cameraSupported(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function'
}

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null)
  // Kung walang suporta sa camera, alam na agad ito sa simula pa lang (walang setState sa effect)
  const [status, setStatus] = useState<CameraStatus>(() => (cameraSupported() ? 'starting' : 'unsupported'))

  useEffect(() => {
    if (!cameraSupported()) return

    let cancelled = false
    let stream: MediaStream | null = null

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop())
          return
        }
        stream = s
        const video = videoRef.current
        if (video) {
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
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  return { videoRef, status }
}
