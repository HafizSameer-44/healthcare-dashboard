import { useState } from 'react'
import { Lock, Database, Download, Trash2, Eraser, Sparkles, Loader2, KeyRound } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useStore } from '../lib/store'
import { useTheme, Field, Confirm } from '../components/ui'

function Toggle({ label, desc, on, onChange }) {
  return (
    <div className="toggle-row">
      <div><b>{label}</b><div style={{ color: 'var(--muted)', fontSize: 13 }}>{desc}</div></div>
      <button className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} role="switch" aria-checked={on} aria-label={label} />
    </div>
  )
}

export default function SettingsPage() {
  const { user, isDemo, updateProfile, changePassword } = useAuth()
  const { state, toast, loadSample, clearData, exportAll } = useStore()
  const [theme, toggleTheme] = useTheme()
  const [p, setP] = useState({ name: user.name, clinic: user.clinic, role: user.role })
  const [busy, setBusy] = useState('')
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState(null)

  const saveProfile = async (e) => {
    e.preventDefault()
    setBusy('profile')
    try { await updateProfile(p); toast('Profile saved') } catch (err) { toast(err.message, 'bad') } finally { setBusy('') }
  }
  const setPref = async (k, v) => {
    try { await updateProfile({ prefs: { ...user.prefs, [k]: v } }); toast('Preference saved') } catch (err) { toast(err.message, 'bad') }
  }
  const savePw = async (e) => {
    e.preventDefault()
    if (pw.length < 6) return toast('Password must be at least 6 characters', 'bad')
    setBusy('pw')
    try { await changePassword(pw); setPw(''); toast('Password changed') } catch (err) { toast(err.message, 'bad') } finally { setBusy('') }
  }
  const hasSample = state?.eligibility.concat(state.priorAuth, state.denials, state.review).some((r) => r.sample)

  return (
    <>
      <div className="page-head"><div><h2>Settings</h2><p>Your profile, preferences, security and data.</p></div></div>
      <div className="settings-grid">
        <form className="card" onSubmit={saveProfile}>
          <div className="card-title">Profile</div>
          <Field label="Full name"><input className="input" required value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
          <Field label="Clinic"><input className="input" required value={p.clinic} onChange={(e) => setP({ ...p, clinic: e.target.value })} /></Field>
          <Field label="Role" hint="A label shown next to your name in the audit log."><select className="input" value={p.role} onChange={(e) => setP({ ...p, role: e.target.value })}><option>Biller</option><option>Manager</option><option>Admin</option></select></Field>
          <Field label="Email"><input className="input" value={user.email} disabled /></Field>
          <button className="btn btn-primary" disabled={busy === 'profile'}>{busy === 'profile' && <Loader2 size={16} className="spin" />} Save profile</button>
        </form>

        <div className="card">
          <div className="card-title">Preferences</div>
          <Toggle label="Dark mode" desc="Easier on the eyes at night" on={theme === 'dark'} onChange={toggleTheme} />
          <Toggle label="Daily summary email" desc="Saved now, sending needs an email service (coming later)" on={user.prefs.email} onChange={(v) => setPref('email', v)} />
          <Toggle label="Alert on new denials" desc="Saved now, alerts need an ERA connection (coming later)" on={user.prefs.denial} onChange={(v) => setPref('denial', v)} />
          <Toggle label="Flag low-confidence drafts" desc="Below 75% confidence" on={user.prefs.lowconf} onChange={(v) => setPref('lowconf', v)} />
        </div>

        <form className="card" onSubmit={savePw}>
          <div className="card-title"><KeyRound size={15} style={{ verticalAlign: -2 }} /> Security</div>
          <div className="secure-badge" style={{ marginBottom: 14 }}><Lock size={16} /> Your data is private to your account</div>
          <Field label="New password"><input className="input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 6 characters" autoComplete="new-password" /></Field>
          <button className="btn btn-ghost" disabled={busy === 'pw'}>{busy === 'pw' && <Loader2 size={16} className="spin" />} Change password</button>
          <p className="card-sub" style={{ marginTop: 14, marginBottom: 0 }}>The audit log is append-only: entries cannot be edited or deleted, even by you.</p>
        </form>

        <div className="card">
          <div className="card-title"><Database size={15} style={{ verticalAlign: -2 }} /> Your data</div>
          <p className="card-sub">{isDemo ? 'Demo Mode: data is saved only in this browser.' : 'Saved in your Supabase database, separate from every other account.'}</p>
          <div style={{ display: 'grid', gap: 10 }}>
            <button className="btn btn-ghost" onClick={exportAll}><Download size={16} /> Export workspace (JSON)</button>
            <button className="btn btn-ghost" onClick={loadSample}><Sparkles size={16} /> Load fake sample data</button>
            {hasSample && <button className="btn btn-ghost" onClick={() => setConfirm('sample')}><Eraser size={16} /> Remove sample data only</button>}
            <button className="btn btn-bad" onClick={() => setConfirm('all')}><Trash2 size={16} /> Delete all workspace data</button>
          </div>
        </div>
      </div>
      {confirm === 'sample' && <Confirm title="Remove sample data?" text="Only the fake sample records are removed. Anything you added yourself stays." confirmLabel="Remove" onConfirm={() => clearData(true)} onClose={() => setConfirm(null)} />}
      {confirm === 'all' && <Confirm title="Delete all workspace data?" text="Every patient, prior auth, denial and review item is removed. Your account and audit log stay. This cannot be undone." onConfirm={() => clearData(false)} onClose={() => setConfirm(null)} />}
    </>
  )
}
