import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from './authContext'

// Nagbabantay ng protected page. Kapag walang session, ipadadala sa /login at babalik dito pagkatapos mag-sign in.
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <p className="auth-loading" role="status">
        Checking your session...
      </p>
    )
  }

  if (status === 'signed-out') {
    const next = location.pathname + location.search + location.hash
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />
  }

  return <>{children}</>
}
