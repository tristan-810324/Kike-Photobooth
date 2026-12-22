// Little touches when a photo is taken: a white flash and a shutter click.

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

export function flash(el: HTMLElement | null) {
  if (!el || reducedMotion() || typeof el.animate !== 'function') return
  el.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 350, easing: 'ease-out' })
}

let audio: AudioContext | null = null

// One sharp click, a little band-passed noise with a very fast decay
function click(ctx: AudioContext, when: number, peak: number) {
  const length = Math.floor(ctx.sampleRate * 0.05)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp((-i / length) * 60)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 2400
  band.Q.value = 1.2
  const gain = ctx.createGain()
  gain.gain.value = peak
  source.connect(band).connect(gain).connect(ctx.destination)
  source.start(when)
}

// A camera shutter: the mirror clicks up, then down a moment later. Quieter than before.
export function playShutter() {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    const now = audio.currentTime
    click(audio, now, 0.22)
    click(audio, now + 0.07, 0.14)
  } catch {
    // no audio available, that is fine
  }
}
