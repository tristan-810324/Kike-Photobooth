import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ApiError, apiRequest } from '../../lib/api'
import { AuthContext, type AuthStatus, type User } from './authContext'

// Mga hintay bago ulitin ang tanong sa server kapag hindi ito maabot (cold start, mahinang signal sa phone).
const RETRY_DELAYS_MS = [500, 1500]

type SessionCheck = { kind: 'user'; user: User } | { kind: 'none' } | { kind: 'unreachable' }

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

// Tinatanong ang server kung sino ang naka-sign in.
// 401 lang ang ibig sabihin ay walang session. Ibang error (network, server na gising pa lang, 5xx)
// ay hindi patunay na naka-sign out ang user, kaya uulitin muna bago sumuko.
async function checkSession(): Promise<SessionCheck> {
  for (let attempt = 0; ; attempt++) {
    try {
      const { user } = await apiRequest<{ user: User }>('/api/auth/me')
      return { kind: 'user', user }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return { kind: 'none' }
      if (attempt >= RETRY_DELAYS_MS.length) {
        console.error(err)
        return { kind: 'unreachable' }
      }
      await wait(RETRY_DELAYS_MS[attempt])
    }
  }
}

// Tinitingnan ang session pagbukas ng site, at muli kapag bumalik ang user sa tab o nagising ang phone.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')

  // Laging ang pinakabagong status ang nababasa, kahit sa loob ng async na tawag
  const statusRef = useRef<AuthStatus>('loading')
  useEffect(() => {
    statusRef.current = status
  }, [status])

  // Ina-update ang status ayon sa sagot ng server. Kapag hindi maabot ang server, hindi binabago ang alam na status.
  const applyCheck = useCallback((result: SessionCheck): boolean => {
    if (result.kind === 'user') {
      setUser(result.user)
      setStatus('signed-in')
      return true
    }
    if (result.kind === 'none') {
      setUser(null)
      setStatus('signed-out')
      return false
    }
    return statusRef.current === 'signed-in'
  }, [])

  // Tinatanong ulit ang server. Ibinabalik kung naka-sign in ang user.
  const refresh = useCallback(async (): Promise<boolean> => applyCheck(await checkSession()), [applyCheck])

  // Unang tingin pagbukas ng site
  useEffect(() => {
    checkSession().then(applyCheck)
  }, [applyCheck])

  // Sa phone, madalas nagbabago ang session habang naka-background ang tab. Titingin ulit pagbalik.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    window.addEventListener('pageshow', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      window.removeEventListener('pageshow', onVisible)
    }
  }, [refresh])

  const signInWithGoogle = useCallback(async (credential: string) => {
    const { user } = await apiRequest<{ user: User }>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    })
    setUser(user)
    setStatus('signed-in')
  }, [])

  const signOut = useCallback(async () => {
    await apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' })
    setUser(null)
    setStatus('signed-out')
  }, [])

  const value = useMemo(
    () => ({ status, user, signInWithGoogle, signOut, refresh }),
    [status, user, signInWithGoogle, signOut, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
