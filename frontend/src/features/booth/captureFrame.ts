// Kumukuha ng kuha mula sa video at sinusuri kung maganda ito (hindi madilim, hindi malabo).

export const CAPTURE_WIDTH = 720
const JPEG_QUALITY = 0.85

// Mga threshold. Kailangang i-calibrate sa totoong camera.
const DARK_MEAN = 45 // average brightness (0 hanggang 255) sa ilalim nito = madilim
const BLUR_EDGE = 3 // average na pagkakaiba ng magkatabing pixel sa ilalim nito = malabo

export interface CapturedFrame {
  dataUrl: string
  good: boolean
  reason?: 'dark' | 'blurry'
}

// Sinusuri ang frame sa maliit na bersyon (80px ang lapad) para mabilis
function checkQuality(source: HTMLCanvasElement): { good: boolean; reason?: 'dark' | 'blurry' } {
  const sw = 80
  const sh = Math.max(1, Math.round((sw * source.height) / source.width))
  const probe = document.createElement('canvas')
  probe.width = sw
  probe.height = sh
  const ctx = probe.getContext('2d')
  if (!ctx) return { good: true }

  ctx.drawImage(source, 0, 0, sw, sh)
  const { data } = ctx.getImageData(0, 0, sw, sh)

  const gray = new Float32Array(sw * sh)
  let sum = 0
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    const g = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]
    gray[i] = g
    sum += g
  }

  if (sum / gray.length < DARK_MEAN) return { good: false, reason: 'dark' }

  let edge = 0
  let count = 0
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw - 1; x++) {
      edge += Math.abs(gray[y * sw + x + 1] - gray[y * sw + x])
      count++
    }
  }
  if (edge / count < BLUR_EDGE) return { good: false, reason: 'blurry' }

  return { good: true }
}

// Kinukuha ang kasalukuyang frame. Kapag naka-on ang mirror, binabaligtad ito para pareho ang nakikita sa preview at ang nasa kuha
export function captureFrame(video: HTMLVideoElement, canvas: HTMLCanvasElement, mirror = true): CapturedFrame {
  const vw = video.videoWidth
  const vh = video.videoHeight
  if (!vw || !vh) return { dataUrl: '', good: false, reason: 'dark' }

  const w = CAPTURE_WIDTH
  const h = Math.round((CAPTURE_WIDTH * vh) / vw)
  canvas.width = w
  canvas.height = h

  const ctx = canvas.getContext('2d')
  if (!ctx) return { dataUrl: '', good: false, reason: 'dark' }

  if (mirror) {
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(video, 0, 0, w, h)
  ctx.setTransform(1, 0, 0, 1, 0, 0)

  const quality = checkQuality(canvas)
  return { dataUrl: canvas.toDataURL('image/jpeg', JPEG_QUALITY), ...quality }
}
