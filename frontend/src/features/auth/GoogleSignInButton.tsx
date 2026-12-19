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

    let script = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_SRC}"]`)
    const init = () => {
      if (!window.google || !buttonRef.current || !CLIENT_ID) return
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        ux_mode: 'popup',
        callback: (response) => callbacks.current.onCredential(response.credential),
      })
      buttonRef.current.replaceChildren()
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'pill',
        width: 280,
      })
      setReady(true)
    }

    if (window.google) {
      init()
      return
    }

    if (!script) {
      script = document.createElement('script')
      script.src = GIS_SCRIPT_SRC
      script.async = true
      script.defer = true
      document.head.appendChild(script)
    }
    const onLoad = () => init()
    const onFail = () => callbacks.current.onError("Couldn't load Google sign-in. Check your connection.")
    script.addEventListener('load', onLoad)
    script.addEventListener('error', onFail)
    return () => {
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
