import { useState } from 'react'
import { ShieldCheck, Lock, RotateCcw, Database } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useStore } from '../lib/store'
import { useTheme } from '../components/ui'

function Toggle({ label, desc, on, onChange }) {
  return (
    <div className="toggle-row">
      <div><b>{label}</b><div style={{ color: 'var(--muted)', fontSize: 13 }}>{desc}</div></div>
      <button className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} role="switch" aria-checked={on} aria-label={label} />
    </div>
  )
}

export default function SettingsPage() {
  const { user, isDemo } = useAuth()
  const { resetDemo, toast } = useStore()
  const [theme, toggleTheme] = useTheme()
  const [prefs, setPrefs] = useState({ email: true, denial: true, lowconf: false, twofa: true })
  const set = (k) => (v) => { setPrefs((p) => ({ ...p, [k]: v })); toast('Preference saved') }

  return (
    <>
      <div className="page-head"><div><h2>Settings</h2><p>Profile, notifications, roles and security.</p></div></div>
      <div className="settings-grid">
        <div className="card">
          <div className="card-title">Profile</div>
          <div className="toggle-row"><span>Name</span><b>{user.name}</b></div>
          <div className="toggle-row"><span>Email</span><b>{user.email}</b></div>
          <div className="toggle-row"><span>Role</span><b>{user.role}</b></div>
          <div className="toggle-row"><span>Clinic</span><b>{user.clinic}</b></div>
          <Toggle label="Dark mode" desc="Easier on the eyes at night" on={theme === 'dark'} onChange={toggleTheme} />
        </div>
        <div className="card">
          <div className="card-title">Notifications</div>
          <Toggle label="Email me about new drafts" desc="Daily summary of AI work" on={prefs.email} onChange={set('email')} />
          <Toggle label="Alert on new denials" desc="As soon as an ERA arrives" on={prefs.denial} onChange={set('denial')} />
          <Toggle label="Flag low-confidence drafts" desc="Below 75% confidence" on={prefs.lowconf} onChange={set('lowconf')} />
        </div>
        <div className="card">
          <div className="card-title">Security</div>
          <div className="secure-badge" style={{ marginBottom: 10 }}><Lock size={16} /> Private VPC deployment · HIPAA-ready</div>
          <Toggle label="Two-factor sign-in" desc="Recommended for all staff" on={prefs.twofa} onChange={set('twofa')} />
          <div className="toggle-row"><span><ShieldCheck size={14} style={{ verticalAlign: -2 }} /> Audit log</span><span className="pill ok">Immutable</span></div>
        </div>
        <div className="card">
          <div className="card-title">Roles</div>
          <div className="toggle-row"><span><b>Biller</b><br /><small style={{ color: 'var(--muted)' }}>Review and approve drafts</small></span></div>
          <div className="toggle-row"><span><b>Manager</b><br /><small style={{ color: 'var(--muted)' }}>Plus reports and payer rules</small></span></div>
          <div className="toggle-row"><span><b>Admin</b><br /><small style={{ color: 'var(--muted)' }}>Plus users and security</small></span></div>
        </div>
        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <div className="card-title"><Database size={15} style={{ verticalAlign: -2 }} /> Data</div>
          <p className="card-sub">{isDemo ? 'Demo Mode: data is saved only in this browser.' : 'Connected to Supabase: your workspace and audit log are stored in your database.'}</p>
          <button className="btn btn-ghost" onClick={resetDemo}><RotateCcw size={16} /> Reset sample data</button>
        </div>
      </div>
    </>
  )
}
