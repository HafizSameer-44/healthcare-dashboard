import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { PartyPopper, CheckCircle2, Loader2 } from 'lucide-react'
import { Modal } from './ui'
import { useAuth } from '../lib/auth'
import { useStore } from '../lib/store'

const COLORS = ['#0d9488', '#2563eb', '#f59e0b', '#ef4444', '#8b5cf6', '#10b981']

export default function Welcome() {
  const { user, updateProfile } = useAuth()
  const { loadSample } = useStore()
  const [busy, setBusy] = useState('')
  const [done, setDone] = useState(false)
  const bits = useMemo(() => Array.from({ length: 46 }, (_, i) => ({ left: Math.random() * 100, delay: Math.random() * 0.9, color: COLORS[i % COLORS.length], dur: 2.2 + Math.random() * 1.6 })), [])

  const finish = async (withSample) => {
    setBusy(withSample ? 'sample' : 'empty')
    try {
      if (withSample) await loadSample()
      await updateProfile({ welcomed: true })
    } finally { setDone(true) }
  }
  if (done) return null

  return (
    <>
      <div className="confetti" aria-hidden="true">{bits.map((b, i) => <i key={i} style={{ left: `${b.left}%`, background: b.color, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s` }} />)}</div>
      <Modal title="Welcome" onClose={() => finish(false)} width={480}>
        <div className="welcome">
          <motion.div className="badge" initial={{ scale: 0, rotate: -25 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}><PartyPopper size={34} color="#fff" /></motion.div>
          <h2>Congratulations, {user.name.split(' ')[0]}!</h2>
          <p>You have joined ClaimPilot. Your private workspace for <b>{user.clinic}</b> is ready.</p>
          <ul>
            <li><CheckCircle2 size={17} /> Add patients, denials and prior auths in your own workspace</li>
            <li><CheckCircle2 size={17} /> Draft appeals from your chart notes, then approve with one click</li>
            <li><CheckCircle2 size={17} /> Every action is saved to your audit log</li>
          </ul>
          <div style={{ display: 'grid', gap: 10 }}>
            <button className="btn btn-primary btn-lg" disabled={!!busy} onClick={() => finish(true)}>{busy === 'sample' && <Loader2 size={18} className="spin" />} Explore with sample data</button>
            <button className="btn btn-ghost" disabled={!!busy} onClick={() => finish(false)}>{busy === 'empty' && <Loader2 size={16} className="spin" />} Start with an empty workspace</button>
          </div>
          <p style={{ fontSize: 12, marginTop: 14, marginBottom: 0 }}>Sample data is fake. You can remove it anytime in Settings. Never enter real patient information in a demo.</p>
        </div>
      </Modal>
    </>
  )
}
