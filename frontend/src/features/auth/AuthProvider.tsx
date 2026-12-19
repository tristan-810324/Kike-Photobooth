import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, apiRequest } from '../../lib/api'
import { AuthContext, type AuthStatus, type User } from './authContext'

// Tinitingnan ang session pagbukas ng site. Walang session, naka-"signed-out" lang, hindi error.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')

  useEffect(() => {
    let cancelled = false
    apiRequest<{ user: User }>('/api/auth/me')
      .then(({ user }) => {
        if (cancelled) return
        setUser(user)
        setStatus('signed-in')
      })
      .catch((err: unknown) => {
        if (cancelled) return
        // 401 = walang session. Ibang error (hal. server down) ay ituturing ding signed-out para hindi ma-stuck ang loading.
        if (!(err instanceof ApiError)) console.error(err)
        setUser(null)
        setStatus('signed-out')
      })
    return () => {
      cancelled = true
    }
  }, [])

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
    () => ({ status, user, signInWithGoogle, signOut }),
    [status, user, signInWithGoogle, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
