import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, Loader2, Lightbulb, Plus, Trash2, FileText, Trophy, XCircle } from 'lucide-react'
import { StatusPill, Modal, Field, EmptyState, Confirm } from '../components/ui'
import { useStore } from '../lib/store'
import { draftAppeal, fmtMoney, uid } from '../lib/agents'
import { payers, eraCodes } from '../lib/data'

const blank = { patient: '', claim: '', payer: 'Aetna', amount: '', code: 'CO-50' }

function DenialForm({ onSave, onClose }) {
  const [f, setF] = useState(blank)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const info = eraCodes[f.code]
  return (
    <Modal title="Add denied claim" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave({ ...f, amount: Number(f.amount) || 0, reason: info.reason, plain: info.plain, win: info.win }) }}>
        <div className="row2">
          <Field label="Patient name"><input className="input" required value={f.patient} onChange={set('patient')} /></Field>
          <Field label="Claim number"><input className="input" required value={f.claim} onChange={set('claim')} placeholder="CLM-12345" /></Field>
        </div>
        <div className="row2">
          <Field label="Payer"><select className="input" value={f.payer} onChange={set('payer')}>{payers.map((p) => <option key={p}>{p}</option>)}</select></Field>
          <Field label="Denied amount ($)"><input className="input" type="number" min="0" required value={f.amount} onChange={set('amount')} /></Field>
        </div>
        <Field label="Denial code (from the ERA / 835)">
          <select className="input" value={f.code} onChange={set('code')}>{Object.entries(eraCodes).map(([c, v]) => <option key={c} value={c}>{c}: {v.reason}</option>)}</select>
        </Field>
        <div className="banner info" style={{ marginBottom: 14 }}><Lightbulb size={16} style={{ flexShrink: 0, marginTop: 2 }} /><div>{info.plain}</div></div>
        <div className="form-actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary">Add denial</button></div>
      </form>
    </Modal>
  )
}

function DraftModal({ denial, onDraft, onClose }) {
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <Modal title={`Draft appeal: ${denial.claim}`} onClose={onClose} width={640}>
      <p className="card-sub">Paste the relevant chart notes, one finding per line. The draft will cite the lines that match this denial type ({denial.code}). Leave empty to get a draft with placeholders.</p>
      <textarea className="input" style={{ minHeight: 170 }} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={'Chronic lumbar radiculopathy, ICD-10 M54.16, symptoms over 8 weeks\nFailed 6 weeks of physical therapy and NSAIDs\nMRI shows L4-L5 disc protrusion'} />
      <p className="card-sub" style={{ marginTop: 8 }}>Use fake or de-identified notes in this demo.</p>
      <div className="form-actions">
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={busy} onClick={async () => { setBusy(true); await onDraft(notes); setBusy(false) }}>{busy ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />} Create draft</button>
      </div>
    </Modal>
  )
}

export default function Denials() {
  const { state, save, patch, remove, toast, logAudit, loadSample } = useStore()
  const [open, setOpen] = useState(null)
  const [adding, setAdding] = useState(false)
  const [drafting, setDrafting] = useState(null)
  const [del, setDel] = useState(null)
  if (!state) return null

  const openTotal = state.denials.filter((d) => d.status === 'Open').reduce((a, d) => a + d.amount, 0)

  const add = async (row) => {
    const rec = { ...row, id: uid('DN'), status: 'Open', sample: false }
    await save('denials', rec)
    logAudit('Added', `${rec.id} ${rec.claim}`, `Denial ${rec.code} for ${fmtMoney(rec.amount)} added`)
    toast('Denial added')
    setAdding(false)
  }
  const draft = async (notes) => {
    const d = drafting
    const item = await draftAppeal(d, notes)
    await save('review', item)
    await patch('denials', d.id, { status: 'Draft ready' })
    logAudit('Drafted', `${item.id} ${item.title}`, notes.trim() ? 'Appeal drafted from chart notes' : 'Appeal drafted with placeholders', 'ClaimPilot Assistant')
    toast('Appeal drafted. Find it in the review queue.')
    setDrafting(null)
  }
  const outcome = async (d, result) => {
    await patch('denials', d.id, { status: result })
    logAudit(result, `${d.id} ${d.claim}`, `Appeal marked ${result.toLowerCase()} (${fmtMoney(d.amount)})`)
    toast(result === 'Won' ? `Recovered ${fmtMoney(d.amount)}` : 'Marked as lost')
  }

  return (
    <>
      <div className="page-head">
        <div><h2>Denial Appeals</h2><p>Denial codes explained in plain English, with appeals drafted from your chart notes.</p></div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {openTotal > 0 && <div className="pill bad" style={{ fontSize: 13, padding: '6px 14px' }}>{fmtMoney(openTotal)} open</div>}
          <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> Add denial</button>
        </div>
      </div>
      {!state.denials.length ? (
        <div className="card"><EmptyState icon={FileText} title="No denied claims yet" text="Add a denied claim with its ERA code. ClaimPilot explains the reason and drafts an appeal from your chart notes.">
          <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> Add denial</button>
          <button className="btn btn-ghost" onClick={loadSample}>Load sample data</button>
        </EmptyState></div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Claim</th><th>Payer</th><th>Amount</th><th>Reason</th><th>Starting odds</th><th>Status</th><th /></tr></thead>
              <tbody>
                {state.denials.map((d) => (
                  <Fragment key={d.id}>
                    <tr style={{ cursor: 'pointer' }} onClick={() => setOpen(open === d.id ? null : d.id)}>
                      <td className="cell-main"><b>{d.patient}</b><small>{d.claim}</small></td>
                      <td>{d.payer}</td>
                      <td><b>{fmtMoney(d.amount)}</b></td>
                      <td className="cell-main"><b>{d.code}</b><small>{d.reason}</small></td>
                      <td style={{ minWidth: 120 }}>
                        <b style={{ fontSize: 13 }}>{d.win}%</b>
                        <div className={`meter ${d.win < 50 ? 'warn' : ''}`} style={{ marginTop: 4 }}><i style={{ width: `${d.win}%` }} /></div>
                      </td>
                      <td><StatusPill status={d.status} /></td>
                      <td onClick={(e) => e.stopPropagation()}><div className="row-actions">
                        {d.status === 'Open' && <button className="btn btn-primary btn-sm" onClick={() => setDrafting(d)}><Sparkles size={14} /> Draft appeal</button>}
                        {d.status === 'Draft ready' && <Link to="/app/review" className="btn btn-ghost btn-sm">Review</Link>}
                        {d.status === 'Appeal submitted' && <>
                          <button className="btn btn-ok btn-sm" onClick={() => outcome(d, 'Won')}><Trophy size={14} /> Won</button>
                          <button className="btn btn-bad btn-sm" onClick={() => outcome(d, 'Lost')}><XCircle size={14} /> Lost</button>
                        </>}
                        <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setDel(d)} aria-label="Delete"><Trash2 size={14} /></button>
                      </div></td>
                    </tr>
                    {open === d.id && (
                      <tr><td colSpan={7} style={{ background: 'var(--surface-2)' }}>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                          <Lightbulb size={18} color="var(--warn)" style={{ flexShrink: 0, marginTop: 2 }} />
                          <div><b>What this means:</b> {d.plain}</div>
                        </div>
                      </td></tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <p className="card-sub" style={{ marginTop: 12, marginBottom: 0 }}>Click a row for the plain-English reason. Starting odds are a rough estimate by denial type. Once the payer responds, mark the appeal Won or Lost so your recovered total stays accurate.</p>
        </div>
      )}
      {adding && <DenialForm onSave={add} onClose={() => setAdding(false)} />}
      {drafting && <DraftModal denial={drafting} onDraft={draft} onClose={() => setDrafting(null)} />}
      {del && <Confirm title="Delete denial?" text={`${del.claim} for ${del.patient} will be removed. The audit log keeps a record.`} onConfirm={() => { remove('denials', del.id); logAudit('Deleted', `${del.id} ${del.claim}`, 'Denial removed'); toast('Deleted') }} onClose={() => setDel(null)} />}
    </>
  )
}
