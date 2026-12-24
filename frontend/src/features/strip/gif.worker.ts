// Runs the GIF encoding off the main thread, so the page does not freeze while a GIF is made.
import { encodeGif, type GifFrame } from './gifEncode'

interface EncodeRequest {
  frames: GifFrame[]
  delay: number
}

export type EncodeResponse = { ok: true; bytes: Uint8Array } | { ok: false; message: string }

// The worker's own global scope. Typed here so the page's DOM types stay the only global ones.
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<EncodeRequest>) => void) | null
  postMessage: (message: EncodeResponse, transfer: Transferable[]) => void
}

scope.onmessage = (event) => {
  try {
    const bytes = encodeGif(event.data.frames, event.data.delay)
    scope.postMessage({ ok: true, bytes }, [bytes.buffer as ArrayBuffer])
  } catch {
    scope.postMessage({ ok: false, message: 'The GIF could not be created.' }, [])
  }
}
