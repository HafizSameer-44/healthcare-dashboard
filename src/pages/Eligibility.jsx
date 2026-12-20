import { useMemo, useState } from 'react'
import { RefreshCw, Search, Loader2 } from 'lucide-react'
import { StatusPill } from '../components/ui'
import { useStore } from '../lib/store'
import { runEligibilityCheck, fmtMoney } from '../lib/agents'

const filters = ['All', 'Active', 'Needs attention', 'Inactive']

export default function Eligibility() {
  const { state, setEligibility, toast, logAudit } = useStore()
  const [filter, setFilter] = useState('All')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState({})
  const [all, setAll] = useState(false)

  const rows = useMemo(() => {
    if (!state) return []
    return state.eligibility.filter((r) => (filter === 'All' || r.status === filter) && (r.patient + r.payer).toLowerCase().includes(q.toLowerCase()))
  }, [state, filter, q])
  if (!state) return null

  const recheck = async (row) => {
    setBusy((b) => ({ ...b, [row.id]: true }))
    const next = await runEligibilityCheck(row)
    setEligibility(row.id, next)
    setBusy((b) => ({ ...b, [row.id]: false }))
    logAudit('Checked', `${row.id} ${row.patient}`, next.note, 'AI Agent')
    toast(`${row.patient}: ${next.status}`)
  }
  const recheckAll = async () => {
    setAll(true)
    for (const r of state.eligibility) setEligibility(r.id, await runEligibilityCheck(r))
    logAudit('Checked', `Eligibility batch (${state.eligibility.length} patients)`, 'Coverage re-verified', 'AI Agent')
    setAll(false)
    toast('All coverage re-checked')
  }

  const counts = (s) => state.eligibility.filter((r) => r.status === s).length

  return (
    <>
      <div className="page-head">
        <div><h2>Eligibility Agent</h2><p>Coverage checked 72 hours before each appointment (EDI 270/271 simulated).</p></div>
        <button className="btn btn-primary" onClick={recheckAll} disabled={all}>{all ? <Loader2 size={16} className="spin" /> : <RefreshCw size={16} />} Re-check all</button>
      </div>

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
            <thead><tr><th>Patient</th><th>Visit</th><th>Payer / plan</th><th>Status</th><th>Deductible</th><th>Co-ins</th><th>Co-pay</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => {
                const pct = Math.round((r.deductibleMet / r.deductible) * 100)
                return (
                  <tr key={r.id}>
                    <td className="cell-main"><b>{r.patient}</b><small>{r.id}{r.note ? ` · ${r.note}` : ''}</small></td>
                    <td>{r.visit}</td>
                    <td className="cell-main"><b>{r.payer}</b><small>{r.plan}</small></td>
                    <td><StatusPill status={r.status} /></td>
                    <td style={{ minWidth: 150 }}>
                      <small style={{ color: 'var(--muted)' }}>{fmtMoney(r.deductibleMet)} of {fmtMoney(r.deductible)}</small>
                      <div className="meter" style={{ marginTop: 5 }}><i style={{ width: `${pct}%` }} /></div>
                    </td>
                    <td>{r.coinsurance}%</td>
                    <td>{fmtMoney(r.copay)}</td>
                    <td><button className="btn btn-ghost btn-sm" onClick={() => recheck(r)} disabled={busy[r.id]}>{busy[r.id] ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />} Re-check</button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!rows.length && <div className="empty">No patients match this filter.</div>}
        </div>
      </div>
    </>
  )
}
