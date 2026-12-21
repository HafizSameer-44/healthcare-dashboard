import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Logo } from '../components/ui'
import { useAuth } from '../lib/auth'

export default function Reset() {
  const { user, loading, changePassword } = useAuth()
  const nav = useNavigate()
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (pw.length < 6) return setErr('Password must be at least 6 characters.')
    setBusy(true)
    try { await changePassword(pw); nav('/app') } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }

  return (
    <div className="auth-main" style={{ minHeight: '100vh' }}>
      <form className="auth-form" onSubmit={submit}>
        <Link to="/"><Logo /></Link>
        <h1 style={{ marginTop: 26 }}>Choose a new password</h1>
        {loading ? <Loader2 className="spin" /> : !user ? (
          <p className="sub">This reset link is invalid or has expired. <Link to="/login" style={{ color: 'var(--primary-600)', fontWeight: 600 }}>Request a new one</Link></p>
        ) : (
          <>
            <p className="sub">Signed in as {user.email}</p>
            {err && <div className="err">{err}</div>}
            <div className="field"><label htmlFor="npw">New password</label><input id="npw" type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" required /></div>
            <button className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={busy}>{busy && <Loader2 size={18} className="spin" />} Save password</button>
          </>
        )}
      </form>
    </div>
  )
}
