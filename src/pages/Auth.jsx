import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams, Navigate } from 'react-router-dom'
import { Loader2, ShieldCheck, Zap, FileCheck2, Sparkles } from 'lucide-react'
import { Logo } from '../components/ui'
import { useAuth } from '../lib/auth'

export default function Auth({ mode }) {
  const isSignup = mode === 'signup'
  const { user, signIn, signUp, signInDemo, resetPassword, isDemo } = useAuth()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'Biller', clinic: '' })
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const [forgot, setForgot] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const wantsDemo = params.get('demo') === '1' && isDemo
  useEffect(() => { if (wantsDemo) signInDemo() }, [wantsDemo, signInDemo])

  if (user) return <Navigate to="/app" replace />

  const sendReset = async () => {
    setError(''); setInfo('')
    if (!form.email) return setError('Type your email above first.')
    setBusy(true)
    try { await resetPassword(form.email); setInfo('If that email has an account, a reset link is on its way.') }
    catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (forgot) return sendReset()
    setError(''); setInfo('')
    if (!forgot && form.password.length < 6) return setError('Password must be at least 6 characters.')
    setBusy(true)
    try {
      if (isSignup) {
        const res = await signUp(form)
        if (res.needsConfirmation) setInfo('Check your email to confirm your account, then log in.')
        else nav('/app')
      } else {
        await signIn(form)
        nav('/app')
      }
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <aside className="auth-side">
        <Link to="/" style={{ color: '#fff' }}><Logo /></Link>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h2>Get clinics paid faster, with a human in control.</h2>
          <p>AI drafts the paperwork. Your team approves it.</p>
          <ul>
            <li><Zap size={18} /> Eligibility, prior auth and appeals in one place</li>
            <li><FileCheck2 size={18} /> Every draft shown next to its chart proof</li>
            <li><ShieldCheck size={18} /> Immutable audit log for every action</li>
          </ul>
        </div>
        <small style={{ opacity: 0.7 }}>Sample data only. Never enter real patient information.</small>
      </aside>

      <main className="auth-main">
        <form className="auth-form" onSubmit={submit}>
          <h1>{isSignup ? 'Create your account' : forgot ? 'Reset your password' : 'Welcome back'}</h1>
          <p className="sub">{isSignup ? 'Free to start. No credit card.' : forgot ? 'We will email you a secure reset link.' : 'Log in to your dashboard.'}</p>

          {isDemo && <div className="info-note">Demo Mode: accounts and data are stored only in this browser.</div>}
          {error && <div className="err" role="alert">{error}</div>}
          {info && <div className="info-note" role="status">{info}</div>}

          {isSignup && (
            <>
              <div className="field"><label htmlFor="name">Full name</label><input id="name" className="input" required value={form.name} onChange={set('name')} placeholder="Dana Whitfield" /></div>
              <div className="row2">
                <div className="field"><label htmlFor="clinic">Clinic</label><input id="clinic" className="input" required value={form.clinic} onChange={set('clinic')} placeholder="Riverbend Clinic" /></div>
                <div className="field"><label htmlFor="role">Role</label>
                  <select id="role" className="input" value={form.role} onChange={set('role')}>
                    <option>Biller</option><option>Manager</option><option>Admin</option>
                  </select>
                </div>
              </div>
            </>
          )}
          <div className="field"><label htmlFor="email">Work email</label><input id="email" type="email" className="input" required value={form.email} onChange={set('email')} placeholder="you@clinic.com" autoComplete="email" /></div>
          {!forgot && <div className="field"><label htmlFor="pw">Password</label><input id="pw" type="password" className="input" required value={form.password} onChange={set('password')} placeholder="At least 6 characters" autoComplete={isSignup ? 'new-password' : 'current-password'} /></div>}
          {!isSignup && !forgot && <div style={{ textAlign: 'right', marginTop: -6, marginBottom: 14 }}><button type="button" className="link-btn" onClick={() => { setForgot(true); setError(''); setInfo('') }}>Forgot password?</button></div>}

          <button className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={busy}>
            {busy && <Loader2 size={18} className="spin" />}
            {isSignup ? 'Create account' : forgot ? 'Send reset link' : 'Log in'}
          </button>
          {forgot && <p className="switch-line"><button type="button" className="link-btn" onClick={() => setForgot(false)}>Back to log in</button></p>}

          {isDemo && !forgot && (
            <>
              <div className="divider">or</div>
              <button type="button" className="btn btn-ghost" style={{ width: '100%' }} onClick={signInDemo}><Sparkles size={16} /> Continue as demo user</button>
            </>
          )}

          {!forgot && <p className="switch-line">
            {isSignup ? <>Already have an account? <Link to="/login">Log in</Link></> : <>New here? <Link to="/signup">Create an account</Link></>}
          </p>}
        </form>
      </main>
    </div>
  )
}
