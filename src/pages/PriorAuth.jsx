import { useState } from 'react'
import { motion } from 'framer-motion'
import { AlertCircle, Sparkles, Loader2, ChevronRight, ChevronLeft } from 'lucide-react'
import { StatusPill } from '../components/ui'
import { useStore } from '../lib/store'
import { buildAuthPacket } from '../lib/agents'

const stages = ['Drafting', 'Needs Review', 'Submitted', 'Approved']

export default function PriorAuth() {
  const { state, moveAuth, addReview, toast, logAudit, nextId } = useStore()
  const [busy, setBusy] = useState(null)
  if (!state) return null

  const build = async (p) => {
    setBusy(p.id)
    const item = await buildAuthPacket(p, nextId)
    addReview(item)
    moveAuth(p.id, 'Needs Review')
    logAudit('Drafted', `${item.id} ${item.title}`, `Packet drafted: ${p.met} of ${p.total} criteria met`, 'AI Agent')
    setBusy(null)
    toast('Packet drafted and sent to the review queue')
  }

  const shift = (p, dir) => {
    const i = stages.indexOf(p.stage) + dir
    if (i < 0 || i >= stages.length) return
    moveAuth(p.id, stages[i])
    logAudit('Moved', `${p.id} ${p.patient}`, `Stage changed to ${stages[i]}`)
  }

  return (
    <>
      <div className="page-head"><div><h2>Prior Authorization Agent</h2><p>Packets are matched against payer policy rules. Drafts go to the review queue before anything is sent.</p></div></div>
      <div className="board">
        {stages.map((stage) => {
          const items = state.priorAuth.filter((p) => p.stage === stage)
          return (
            <div className="col" key={stage}>
              <div className="col-head">{stage}<span>{items.length}</span></div>
              {items.map((p) => {
                const pct = Math.round((p.met / p.total) * 100)
                return (
                  <motion.div layout key={p.id} className="pa-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                    <div><b>{p.patient}</b><br /><small>{p.item}</small></div>
                    <div>
                      <small style={{ color: 'var(--muted)' }}>{p.met} of {p.total} criteria met · {p.payer}</small>
                      <div className={`meter ${pct < 70 ? 'warn' : ''}`} style={{ marginTop: 5 }}><i style={{ width: `${pct}%` }} /></div>
                    </div>
                    {p.missing.map((m) => <div className="missing" key={m}><AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />{m}</div>)}
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      {stage === 'Drafting' && (
                        <button className="btn btn-primary btn-sm" onClick={() => build(p)} disabled={busy === p.id}>{busy === p.id ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />} Build packet</button>
                      )}
                      <span style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
                        <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => shift(p, -1)} disabled={stage === stages[0]} aria-label="Move back"><ChevronLeft size={15} /></button>
                        <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => shift(p, 1)} disabled={stage === stages[3]} aria-label="Move forward"><ChevronRight size={15} /></button>
                      </span>
                    </div>
                  </motion.div>
                )
              })}
              {!items.length && <p style={{ color: 'var(--muted)', fontSize: 13, textAlign: 'center', padding: 20 }}>Nothing here</p>}
            </div>
          )
        })}
      </div>
    </>
  )
}
