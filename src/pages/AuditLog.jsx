import { useMemo, useState } from 'react'
import { Download, Search, Lock } from 'lucide-react'
import { StatusPill } from '../components/ui'
import { useStore } from '../lib/store'
import { fmtTime } from '../lib/agents'

const actions = ['All', 'Approved', 'Rejected', 'Edited', 'Drafted', 'Won', 'Lost', 'Added', 'Deleted']

export default function AuditLog() {
  const { state, toast } = useStore()
  const [filter, setFilter] = useState('All')
  const [q, setQ] = useState('')
  const rows = useMemo(() => {
    if (!state) return []
    return state.audit.filter((a) => (filter === 'All' || a.action === filter) && ((a.actor || '') + a.target + (a.detail || '')).toLowerCase().includes(q.toLowerCase()))
  }, [state, filter, q])
  if (!state) return null

  const exportCsv = () => {
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`
    const csv = ['Time,User,Action,Target,Detail', ...rows.map((r) => [r.ts, r.actor, r.action, r.target, r.detail].map(esc).join(','))].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'claimpilot-audit-log.csv'
    a.click()
    toast('Audit log exported')
  }

  return (
    <>
      <div className="page-head">
        <div><h2>Audit Log</h2><p><Lock size={13} style={{ verticalAlign: -2 }} /> Read-only. Entries cannot be edited or deleted.</p></div>
        <button className="btn btn-primary" onClick={exportCsv}><Download size={16} /> Export CSV</button>
      </div>
      <div className="card">
        <div className="toolbar">
          <div className="chip-row">{actions.map((f) => <button key={f} className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>{f}</button>)}</div>
          <div style={{ marginLeft: 'auto', position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--muted)' }} />
            <input className="input" style={{ paddingLeft: 34, width: 230 }} placeholder="Search log" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Detail</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtTime(r.ts)}</td>
                  <td>{r.actor}</td>
                  <td><StatusPill status={r.action} /></td>
                  <td>{r.target}</td>
                  <td style={{ color: 'var(--muted)' }}>{r.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <div className="empty">{state.audit.length ? 'No log entries match.' : 'Nothing logged yet. Every action you take will appear here.'}</div>}
        </div>
      </div>
    </>
  )
}
