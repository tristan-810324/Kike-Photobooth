import { useEffect, useRef, useState } from 'react'

// Ang bahagi ng Google Identity Services (GIS) na ginagamit natin
interface GoogleIdentity {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string
        callback: (response: { credential: string }) => void
        ux_mode?: 'popup' | 'redirect'
      }) => void
      renderButton: (
        parent: HTMLElement,
        options: { theme?: 'outline' | 'filled_blue' | 'filled_black'; size?: 'large' | 'medium' | 'small'; text?: string; shape?: 'rectangular' | 'pill'; width?: number },
      ) => void
    }
  }
}

declare global {
  interface Window {
    google?: GoogleIdentity
  }
}

const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
const CLIENT_ID: string | undefined = import.meta.env.VITE_GOOGLE_CLIENT_ID

// Google needs the width as a number of pixels. The button fills the space it is given,
// but never gets narrower than 200px or wider than 360px.
function buttonWidth(slot: HTMLElement): number {
  const available = slot.parentElement?.clientWidth ?? 280
  return Math.max(200, Math.min(360, Math.floor(available)))
}

type Props = {
  onCredential: (credential: string) => void
  onError: (message: string) => void
}

// Ini ang Google button. Ang ibinabalik ay ID token (credential) na bine-verify ng backend.
export default function GoogleSignInButton({ onCredential, onError }: Props) {
  const buttonRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  // Laging ang pinakabagong callback ang tatawagin, kahit mag-iba ang parent sa pagitan ng render
  const callbacks = useRef({ onCredential, onError })
  useEffect(() => {
    callbacks.current = { onCredential, onError }
  }, [onCredential, onError])

  useEffect(() => {
    if (!CLIENT_ID) return

    let initialized = false
    let shownWidth = 0

    // Draws the button at the current width. Google keeps only one button per slot, so it is redrawn on resize.
    const draw = () => {
      const slot = buttonRef.current
      if (!window.google || !slot || !CLIENT_ID) return
      if (!initialized) {
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          ux_mode: 'popup',
          callback: (response) => callbacks.current.onCredential(response.credential),
        })
        initialized = true
      }
      shownWidth = buttonWidth(slot)
      slot.replaceChildren()
      window.google.accounts.id.renderButton(slot, {
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'pill',
        width: shownWidth,
      })
      setReady(true)
    }

    // Redraw only when the width really changes, so the button does not flicker while scrolling
    const observer = new ResizeObserver(() => {
      const slot = buttonRef.current
      if (slot && window.google && buttonWidth(slot) !== shownWidth) draw()
    })
    if (buttonRef.current?.parentElement) observer.observe(buttonRef.current.parentElement)

    let script = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_SRC}"]`)
    const onLoad = () => draw()
    const onFail = () => callbacks.current.onError("Couldn't load Google sign-in. Check your connection.")

    if (window.google) {
      draw()
    } else {
      if (!script) {
        script = document.createElement('script')
        script.src = GIS_SCRIPT_SRC
        script.async = true
        script.defer = true
        document.head.appendChild(script)
      }
      script.addEventListener('load', onLoad)
      script.addEventListener('error', onFail)
    }

    return () => {
      observer.disconnect()
      script?.removeEventListener('load', onLoad)
      script?.removeEventListener('error', onFail)
    }
  }, [])

  if (!CLIENT_ID) {
    return (
      <p className="login-config-note" role="status">
        <code>VITE_GOOGLE_CLIENT_ID</code> is not set. Add it to <code>frontend/.env.local</code> to show the Google button.
      </p>
    )
  }

  return (
    <div className="login-google">
      <div ref={buttonRef} className="login-google-slot" aria-label="Sign in with Google" />
      {!ready && <p className="login-google-loading">Loading Google sign-in...</p>}
    </div>
  )
}
