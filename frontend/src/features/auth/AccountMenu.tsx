import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from './authContext'
import './AccountMenu.css'

// Maliit na user menu sa ilalim ng screen. Lumalabas lang kapag naka-sign in.
export default function AccountMenu() {
  const { status, user, signOut } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)

  if (status !== 'signed-in' || !user) return null

  const handleSignOut = async () => {
    setBusy(true)
    try {
      await signOut()
      navigate('/')
    } catch (err) {
      console.error(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="account-menu">
      {user.avatarUrl && (
        <img className="account-avatar" src={user.avatarUrl} alt="" referrerPolicy="no-referrer" width="28" height="28" />
      )}
      <span className="account-info">
        <span className="account-name" title={user.email}>
          {user.name || user.email}
        </span>
        <span className="account-status">Signed in</span>
      </span>
      <a className="account-link" href="/my-strips">
        My strips
      </a>
      <button className="account-signout" type="button" onClick={handleSignOut} disabled={busy}>
        {busy ? 'Signing out...' : 'Sign out'}
      </button>
    </div>
  )
}
