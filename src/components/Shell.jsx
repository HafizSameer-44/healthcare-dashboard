import { useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, ShieldCheck, ClipboardCheck, FileText, Inbox, ScrollText, Settings as Cog,
  Search, Moon, Sun, LogOut, Menu, Lock, CornerDownLeft, AlertTriangle,
} from 'lucide-react'
import { Logo, Toasts, useTheme } from './ui'
import Welcome from './Welcome'
import { useAuth } from '../lib/auth'
import { useStore } from '../lib/store'

const nav = [
  { to: '/app', label: 'Command Center', icon: LayoutDashboard, end: true },
  { to: '/app/eligibility', label: 'Eligibility', icon: ShieldCheck },
  { to: '/app/prior-auth', label: 'Prior Authorization', icon: ClipboardCheck },
  { to: '/app/denials', label: 'Denial Appeals', icon: FileText },
  { to: '/app/review', label: 'Review Queue', icon: Inbox, badge: true },
  { to: '/app/audit', label: 'Audit Log', icon: ScrollText },
  { to: '/app/settings', label: 'Settings', icon: Cog },
]

export default function Shell() {
  const { user, signOut } = useAuth()
  const { state, dbError } = useStore()
  const { setupError } = useAuth()
  const [theme, toggleTheme] = useTheme()
  const [open, setOpen] = useState(false)
  const [palette, setPalette] = useState(false)
  const loc = useLocation()
  const navigate = useNavigate()

  useEffect(() => setOpen(false), [loc.pathname])
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p) }
      if (e.key === 'Escape') setPalette(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const pending = state ? state.review.filter((r) => r.status === 'Pending').length : 0
  const title = nav.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)))?.label || 'Dashboard'
  const initials = user.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Logo />
        {nav.map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Icon size={18} /> {label}
            {badge && pending > 0 && <span className="nav-badge">{pending}</span>}
          </NavLink>
        ))}
        <div className="sidebar-foot">
          <div className="secure-badge"><Lock size={16} /> Private workspace · secured</div>
          <div className="user-chip">
            <div className="avatar">{initials}</div>
            <div style={{ minWidth: 0, flex: 1 }}><b>{user.name}</b><small>{user.role} · {user.clinic}</small></div>
            <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={async () => { await signOut(); navigate('/') }} aria-label="Log out" title="Log out"><LogOut size={16} /></button>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-toggle" onClick={() => setOpen((o) => !o)} aria-label="Menu"><Menu size={18} /></button>
          <h1>{title}</h1>
          <button className="search-btn" onClick={() => setPalette(true)}><Search size={16} /><span>Search or jump to...</span><kbd>Ctrl K</kbd></button>
          <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">{theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}</button>
        </header>
        <div className="content">
          {(dbError || setupError) && (
            <div className="banner bad" role="alert"><AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} /><div><b>Database not ready.</b> Run <code>supabase/schema.sql</code> in the Supabase SQL Editor, then refresh. <small style={{ display: 'block', opacity: 0.8 }}>{dbError || setupError}</small></div></div>
          )}
          <Outlet />
        </div>
      </div>

      {state && !user.welcomed && <Welcome />}
      {palette && <Palette onClose={() => setPalette(false)} />}
      <Toasts />
    </div>
  )
}

function Palette({ onClose }) {
  const navigate = useNavigate()
  const { state } = useStore()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)

  const items = useMemo(() => {
    const pages = nav.map((n) => ({ label: `Go to ${n.label}`, to: n.to, icon: n.icon }))
    const patients = state ? [
      ...state.eligibility.map((e) => ({ label: `${e.patient} (eligibility)`, to: '/app/eligibility', icon: ShieldCheck })),
      ...state.denials.map((d) => ({ label: `${d.patient}, ${d.claim} (denial)`, to: '/app/denials', icon: FileText })),
      ...state.priorAuth.map((p) => ({ label: `${p.patient}, ${p.item}`, to: '/app/prior-auth', icon: ClipboardCheck })),
    ] : []
    return [...pages, ...patients].filter((i) => i.label.toLowerCase().includes(q.toLowerCase())).slice(0, 9)
  }, [q, state])

  const go = (i) => { if (i) { navigate(i.to); onClose() } }
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, items.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)) }
    if (e.key === 'Enter') go(items[sel])
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="palette" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Command palette">
        <input autoFocus placeholder="Type a page, patient or claim..." value={q} onChange={(e) => { setQ(e.target.value); setSel(0) }} onKeyDown={onKey} />
        <ul>
          {items.map((i, idx) => (
            <li key={i.label + idx}><button className={idx === sel ? 'sel' : ''} onMouseEnter={() => setSel(idx)} onClick={() => go(i)}><i.icon size={16} /> {i.label}{idx === sel && <CornerDownLeft size={14} style={{ marginLeft: 'auto' }} />}</button></li>
          ))}
          {!items.length && <li style={{ padding: 16, color: 'var(--muted)' }}>No results</li>}
        </ul>
      </div>
    </div>
  )
}
