import { useState } from 'react'
import { motion } from 'framer-motion'
import { AlertCircle, Sparkles, Loader2, ChevronRight, ChevronLeft, Plus, Pencil, Trash2, ClipboardCheck } from 'lucide-react'
import { Modal, Field, EmptyState, Confirm } from '../components/ui'
import { useStore } from '../lib/store'
import { buildAuthPacket, uid } from '../lib/agents'
import { payers } from '../lib/data'

const stages = ['Drafting', 'Needs Review', 'Submitted', 'Approved']
const blank = { patient: '', item: '', payer: 'Medicare', total: 8, met: 0, missingText: '' }

function AuthForm({ initial, onSave, onClose }) {
  const [f, setF] = useState(initial)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const submit = (e) => {
    e.preventDefault()
    const total = Math.max(1, Number(f.total) || 1)
    const met = Math.min(Math.max(0, Number(f.met) || 0), total)
    const missing = f.missingText.split('\n').map((s) => s.trim()).filter(Boolean)
    onSave({ ...f, total, met, missing, confidence: Math.round((met / total) * 100) })
  }
  return (
    <Modal title={initial.id ? 'Edit prior authorization' : 'New prior authorization'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="row2">
          <Field label="Patient name"><input className="input" required value={f.patient} onChange={set('patient')} /></Field>
          <Field label="Payer"><select className="input" value={f.payer} onChange={set('payer')}>{payers.map((p) => <option key={p}>{p}</option>)}</select></Field>
        </div>
        <Field label="Service or equipment" hint="Example: MRI lumbar spine (72148)"><input className="input" required value={f.item} onChange={set('item')} /></Field>
        <div className="row2">
          <Field label="Policy criteria total"><input className="input" type="number" min="1" value={f.total} onChange={set('total')} /></Field>
          <Field label="Criteria met so far"><input className="input" type="number" min="0" value={f.met} onChange={set('met')} /></Field>
        </div>
        <Field label="Missing items" hint="One per line. Leave empty if nothing is missing."><textarea className="input" value={f.missingText} onChange={set('missingText')} placeholder={'Sleep study report\nPhysician order'} /></Field>
        <div className="form-actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary">Save</button></div>
      </form>
    </Modal>
  )
}

export default function PriorAuth() {
  const { state, save, patch, remove, toast, logAudit, loadSample } = useStore()
  const [busy, setBusy] = useState(null)
  const [form, setForm] = useState(null)
  const [del, setDel] = useState(null)
  if (!state) return null

  const store = async (row) => {
    const isNew = !row.id
    const { missingText, ...rest } = row
    const rec = { ...rest, id: row.id || uid('PA'), stage: row.stage || 'Drafting', sample: row.sample || false }
    await save('priorAuth', rec)
    logAudit(isNew ? 'Added' : 'Edited', `${rec.id} ${rec.patient}`, `${rec.item}: ${rec.met} of ${rec.total} criteria met`)
    toast(isNew ? 'Prior authorization added' : 'Updated')
    setForm(null)
  }
  const build = async (p) => {
    setBusy(p.id)
    const item = await buildAuthPacket(p)
    await save('review', item)
    await patch('priorAuth', p.id, { stage: 'Needs Review' })
    logAudit('Drafted', `${item.id} ${item.title}`, `Packet drafted: ${p.met} of ${p.total} criteria met`, 'ClaimPilot Assistant')
    setBusy(null)
    toast('Packet drafted and sent to the review queue')
  }
  const shift = async (p, dir) => {
    const i = stages.indexOf(p.stage) + dir
    if (i < 0 || i >= stages.length) return
    await patch('priorAuth', p.id, { stage: stages[i] })
    logAudit('Moved', `${p.id} ${p.patient}`, `Stage changed to ${stages[i]}`)
  }

  return (
    <>
      <div className="page-head">
        <div><h2>Prior Authorization</h2><p>Track each request against payer criteria. Drafts go to the review queue before anything is sent.</p></div>
        <button className="btn btn-primary" onClick={() => setForm(blank)}><Plus size={16} /> New request</button>
      </div>
      {!state.priorAuth.length ? (
        <div className="card"><EmptyState icon={ClipboardCheck} title="No prior authorizations yet" text="Create a request, record how many payer criteria are met and what is missing, then build a packet for review.">
          <button className="btn btn-primary" onClick={() => setForm(blank)}><Plus size={16} /> New request</button>
          <button className="btn btn-ghost" onClick={loadSample}>Load sample data</button>
        </EmptyState></div>
      ) : (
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
                      {(p.missing || []).map((m) => <div className="missing" key={m}><AlertCircle size={14} style={{ flexShrink: 0, marginTop: 1 }} />{m}</div>)}
                      {stage === 'Drafting' && <button className="btn btn-primary btn-sm" onClick={() => build(p)} disabled={busy === p.id}>{busy === p.id ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />} Build packet</button>}
                      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                        <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => setForm({ ...p, missingText: (p.missing || []).join('\n') })} aria-label="Edit"><Pencil size={13} /></button>
                        <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => setDel(p)} aria-label="Delete"><Trash2 size={13} /></button>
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
      )}
      {form && <AuthForm initial={form} onSave={store} onClose={() => setForm(null)} />}
      {del && <Confirm title="Delete request?" text={`${del.patient}, ${del.item} will be removed. The audit log keeps a record.`} onConfirm={() => { remove('priorAuth', del.id); logAudit('Deleted', `${del.id} ${del.patient}`, 'Prior authorization removed'); toast('Deleted') }} onClose={() => setDel(null)} />}
    </>
  )
}
