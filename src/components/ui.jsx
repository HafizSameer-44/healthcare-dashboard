import { useEffect, useRef, useState } from 'react'
import { animate, motion } from 'framer-motion'
import { Plus, CheckCircle2, AlertTriangle, X } from 'lucide-react'
import { useStore } from '../lib/store'

export function Logo({ size = 20 }) {
  return (
    <span className="logo" style={{ fontSize: size }}>
      <span className="logo-mark"><Plus size={size * 0.9} color="#fff" strokeWidth={3.2} /></span>
      ClaimPilot
    </span>
  )
}

export function CountUp({ value, prefix = '', suffix = '', decimals = 0 }) {
  const [shown, setShown] = useState(0)
  const prev = useRef(0)
  useEffect(() => {
    const controls = animate(prev.current, value, {
      duration: 1.1, ease: 'easeOut',
      onUpdate: (v) => setShown(v),
    })
    prev.current = value
    return () => controls.stop()
  }, [value])
  const text = decimals ? shown.toFixed(decimals) : Math.round(shown).toLocaleString('en-US')
  return <>{prefix}{text}{suffix}</>
}

const tone = {
  Active: 'ok', Inactive: 'bad', 'Needs attention': 'warn',
  Approved: 'ok', Rejected: 'bad', Pending: 'info', Edited: 'info',
  Drafting: 'neutral', 'Needs Review': 'warn', Submitted: 'info',
  Open: 'warn', 'Appeal submitted': 'info', 'Draft ready': 'info', Won: 'ok', Lost: 'bad', Loaded: 'neutral', Cleared: 'neutral', Moved: 'neutral', Drafted: 'neutral', Checked: 'neutral',
}
export const StatusPill = ({ status }) => <span className={`pill ${tone[status] || 'neutral'}`}>{status}</span>

export function Toasts() {
  const { toasts } = useStore()
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tone === 'bad' ? 'bad' : ''}`}>
          {t.tone === 'bad' ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          {t.message}
        </div>
      ))}
    </div>
  )
}

export function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem('claimpilot.theme') || 'light')
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('claimpilot.theme', theme)
  }, [theme])
  return [theme, () => setTheme((t) => (t === 'light' ? 'dark' : 'light'))]
}

export function Modal({ title, onClose, children, width = 560 }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="overlay center" onMouseDown={onClose}>
      <motion.div className="modal" style={{ maxWidth: width }} role="dialog" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.2 }}>
        <div className="modal-head"><h3>{title}</h3><button className="icon-btn" style={{ width: 32, height: 32 }} onClick={onClose} aria-label="Close"><X size={16} /></button></div>
        <div className="modal-body">{children}</div>
      </motion.div>
    </div>
  )
}

export const Field = ({ label, children, hint }) => (
  <div className="field"><label>{label}</label>{children}{hint && <small style={{ color: 'var(--muted)', fontSize: 12 }}>{hint}</small>}</div>
)

export function EmptyState({ icon: Icon, title, text, children }) {
  return (
    <div className="empty">
      <Icon size={38} />
      <h3 style={{ color: 'var(--text)', fontSize: 18, marginBottom: 6 }}>{title}</h3>
      <p style={{ maxWidth: 420, margin: '0 auto 16px' }}>{text}</p>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>{children}</div>
    </div>
  )
}

export function Confirm({ title, text, confirmLabel = 'Delete', onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose} width={420}>
      <p style={{ color: 'var(--muted)', marginBottom: 18 }}>{text}</p>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-bad" onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</button>
      </div>
    </Modal>
  )
}
