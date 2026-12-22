import { createContext, useContext } from 'react'

export interface User {
  id: string
  email: string
  name: string
  avatarUrl: string | null
}

export type AuthStatus = 'loading' | 'signed-in' | 'signed-out'

export interface AuthContextValue {
  status: AuthStatus
  user: User | null
  signInWithGoogle: (credential: string) => Promise<void>
  signOut: () => Promise<void>
  // Tinatanong ulit ang server. Ibinabalik kung naka-sign in ang user.
  refresh: () => Promise<boolean>
}

// Nasa sariling file ang context at hook para mag-stay ang AuthContext.tsx na component lang ang export (fast refresh)
export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
