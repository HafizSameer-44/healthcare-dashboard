import { useMemo, useState } from 'react'
import { RefreshCw, Search, Loader2, Plus, Pencil, Trash2, ShieldCheck, Info } from 'lucide-react'
import { StatusPill, Modal, Field, EmptyState, Confirm } from '../components/ui'
import { useStore } from '../lib/store'
import { runEligibilityCheck, fmtMoney, fmtVisit, fmtTime, uid } from '../lib/agents'
import { payers } from '../lib/data'

const filters = ['All', 'Active', 'Needs attention', 'Inactive']
const blank = { patient: '', age: '', payer: 'Aetna', plan: '', visit: '', status: 'Active', deductible: 0, deductibleMet: 0, coinsurance: 20, copay: 0, note: '' }

function PatientForm({ initial, onSave, onClose }) {
  const [f, setF] = useState(initial)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const submit = (e) => {
    e.preventDefault()
    onSave({ ...f, age: Number(f.age) || null, deductible: Number(f.deductible) || 0, deductibleMet: Math.min(Number(f.deductibleMet) || 0, Number(f.deductible) || 0), coinsurance: Number(f.coinsurance) || 0, copay: Number(f.copay) || 0 })
  }
  return (
    <Modal title={initial.id ? 'Edit patient coverage' : 'Add patient'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="row2">
          <Field label="Patient name"><input className="input" required value={f.patient} onChange={set('patient')} /></Field>
          <Field label="Age"><input className="input" type="number" min="0" max="120" value={f.age ?? ''} onChange={set('age')} /></Field>
        </div>
        <div className="row2">
          <Field label="Payer"><select className="input" value={f.payer} onChange={set('payer')}>{payers.map((p) => <option key={p}>{p}</option>)}</select></Field>
          <Field label="Plan"><input className="input" value={f.plan ?? ''} onChange={set('plan')} placeholder="PPO Choice" /></Field>
        </div>
        <div className="row2">
          <Field label="Next visit"><input className="input" type="datetime-local" value={/^\d{4}-/.test(f.visit || '') ? f.visit : ''} onChange={set('visit')} /></Field>
          <Field label="Coverage status"><select className="input" value={f.status} onChange={set('status')}><option>Active</option><option>Needs attention</option><option>Inactive</option></select></Field>
        </div>
        <div className="row2">
          <Field label="Deductible ($)"><input className="input" type="number" min="0" value={f.deductible} onChange={set('deductible')} /></Field>
          <Field label="Deductible met ($)"><input className="input" type="number" min="0" value={f.deductibleMet} onChange={set('deductibleMet')} /></Field>
        </div>
        <div className="row2">
          <Field label="Co-insurance (%)"><input className="input" type="number" min="0" max="100" value={f.coinsurance} onChange={set('coinsurance')} /></Field>
          <Field label="Co-pay ($)"><input className="input" type="number" min="0" value={f.copay} onChange={set('copay')} /></Field>
        </div>
        <Field label="Note"><input className="input" value={f.note ?? ''} onChange={set('note')} placeholder="e.g. Secondary coverage not on file" /></Field>
        <div className="form-actions"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary">Save</button></div>
      </form>
    </Modal>
  )
}

export default function Eligibility() {
  const { state, save, remove, patch, toast, logAudit, loadSample } = useStore()
  const [filter, setFilter] = useState('All')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState({})
  const [all, setAll] = useState(false)
  const [form, setForm] = useState(null)
  const [del, setDel] = useState(null)

  const rows = useMemo(() => {
    if (!state) return []
    return state.eligibility.filter((r) => (filter === 'All' || r.status === filter) && ((r.patient || '') + (r.payer || '')).toLowerCase().includes(q.toLowerCase()))
  }, [state, filter, q])
  if (!state) return null

  const store = async (row) => {
    const isNew = !row.id
    const rec = { ...row, id: row.id || uid('EL'), sample: row.sample || false }
    await save('eligibility', rec)
    logAudit(isNew ? 'Added' : 'Edited', `${rec.id} ${rec.patient}`, isNew ? 'Patient coverage added' : 'Coverage details updated')
    toast(isNew ? 'Patient added' : 'Patient updated')
    setForm(null)
  }
  const mark = async (row) => {
    setBusy((b) => ({ ...b, [row.id]: true }))
    const next = await runEligibilityCheck(row)
    await save('eligibility', next)
    setBusy((b) => ({ ...b, [row.id]: false }))
    logAudit('Checked', `${row.id} ${row.patient}`, `Coverage marked as ${next.status}`)
    toast(`${row.patient} marked as checked`)
  }
  const markAll = async () => {
    setAll(true)
    for (const r of state.eligibility) await save('eligibility', await runEligibilityCheck(r))
    logAudit('Checked', `Eligibility batch (${state.eligibility.length} patients)`, 'All coverage marked as checked')
    setAll(false)
    toast('All patients marked as checked')
  }
  const counts = (s) => state.eligibility.filter((r) => r.status === s).length

  return (
    <>
      <div className="page-head">
        <div><h2>Eligibility</h2><p>Track coverage for upcoming visits and fix problems before the patient arrives.</p></div>
        <div style={{ display: 'flex', gap: 10 }}>
          {!!state.eligibility.length && <button className="btn btn-ghost" onClick={markAll} disabled={all}>{all ? <Loader2 size={16} className="spin" /> : <RefreshCw size={16} />} Mark all checked</button>}
          <button className="btn btn-primary" onClick={() => setForm(blank)}><Plus size={16} /> Add patient</button>
        </div>
      </div>

      <div className="banner info"><Info size={18} style={{ flexShrink: 0, marginTop: 2 }} /><div>Live payer verification (EDI 270/271) needs a clearinghouse connection, which is not part of this free build. For now you enter coverage details from the payer portal and ClaimPilot tracks them and flags problems.</div></div>

      {!state.eligibility.length ? (
        <div className="card"><EmptyState icon={ShieldCheck} title="No patients yet" text="Add a patient to track their coverage, deductible and co-pay, or load fake sample data to explore.">
          <button className="btn btn-primary" onClick={() => setForm(blank)}><Plus size={16} /> Add patient</button>
          <button className="btn btn-ghost" onClick={loadSample}>Load sample data</button>
        </EmptyState></div>
      ) : (
        <>
          <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <div className="kpi"><div className="kpi-top">Active coverage</div><div className="kpi-val" style={{ color: 'var(--ok)' }}>{counts('Active')}</div></div>
            <div className="kpi"><div className="kpi-top">Needs attention</div><div className="kpi-val" style={{ color: 'var(--warn)' }}>{counts('Needs attention')}</div></div>
            <div className="kpi"><div className="kpi-top">Inactive</div><div className="kpi-val" style={{ color: 'var(--bad)' }}>{counts('Inactive')}</div></div>
          </div>
          <div className="card">
            <div className="toolbar">
              <div className="chip-row">{filters.map((f) => <button key={f} className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>{f}</button>)}</div>
              <div style={{ marginLeft: 'auto', position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--muted)' }} />
                <input className="input" style={{ paddingLeft: 34, width: 230 }} placeholder="Search patient or payer" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Patient</th><th>Visit</th><th>Payer / plan</th><th>Status</th><th>Deductible</th><th>Co-ins / co-pay</th><th /></tr></thead>
                <tbody>
                  {rows.map((r) => {
                    const pct = r.deductible ? Math.round((r.deductibleMet / r.deductible) * 100) : 0
                    return (
                      <tr key={r.id}>
                        <td className="cell-main"><b>{r.patient}</b><small>{r.note || (r.lastChecked ? `Checked ${fmtTime(r.lastChecked)}` : 'Not checked yet')}</small></td>
                        <td>{fmtVisit(r.visit) || '-'}</td>
                        <td className="cell-main"><b>{r.payer}</b><small>{r.plan}</small></td>
                        <td><StatusPill status={r.status} /></td>
                        <td style={{ minWidth: 150 }}>
                          <small style={{ color: 'var(--muted)' }}>{fmtMoney(r.deductibleMet)} of {fmtMoney(r.deductible)}</small>
                          <div className="meter" style={{ marginTop: 5 }}><i style={{ width: `${pct}%` }} /></div>
                        </td>
                        <td>{r.coinsurance}% / {fmtMoney(r.copay)}</td>
                        <td><div className="row-actions">
                          <button className="btn btn-ghost btn-sm" onClick={() => mark(r)} disabled={busy[r.id]} title="Stamp this patient as checked now">{busy[r.id] ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />} Checked</button>
                          <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setForm(r)} aria-label="Edit"><Pencil size={14} /></button>
                          <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setDel(r)} aria-label="Delete"><Trash2 size={14} /></button>
                        </div></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {!rows.length && <div className="empty">No patients match this filter.</div>}
            </div>
          </div>
        </>
      )}
      {form && <PatientForm initial={form} onSave={store} onClose={() => setForm(null)} />}
      {del && <Confirm title="Delete patient?" text={`${del.patient} will be removed from your workspace. The audit log keeps a record.`} onConfirm={() => { remove('eligibility', del.id); logAudit('Deleted', `${del.id} ${del.patient}`, 'Patient removed'); toast('Patient deleted') }} onClose={() => setDel(null)} />}
    </>
  )
}
