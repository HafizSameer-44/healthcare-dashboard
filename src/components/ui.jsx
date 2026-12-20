import { useEffect, useRef, useState } from 'react'
import { animate } from 'framer-motion'
import { Plus, CheckCircle2, AlertTriangle } from 'lucide-react'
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
  Open: 'warn', 'Appeal submitted': 'info', 'Draft ready': 'info',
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
