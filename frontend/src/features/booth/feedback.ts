// Little touches when a photo is taken: a white flash and a shutter click.

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

export function flash(el: HTMLElement | null) {
  if (!el || reducedMotion() || typeof el.animate !== 'function') return
  el.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 350, easing: 'ease-out' })
}

let audio: AudioContext | null = null

// A short burst of noise with a quick fade, like a camera shutter. No sound file needed.
export function playShutter() {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    const length = Math.floor(audio.sampleRate * 0.12)
    const buffer = audio.createBuffer(1, length, audio.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2
    const source = audio.createBufferSource()
    source.buffer = buffer
    const gain = audio.createGain()
    gain.gain.value = 0.35
    source.connect(gain).connect(audio.destination)
    source.start()
  } catch {
    // no audio available, that is fine
  }
}
