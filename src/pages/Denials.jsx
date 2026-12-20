import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, Loader2, Lightbulb } from 'lucide-react'
import { StatusPill } from '../components/ui'
import { useStore } from '../lib/store'
import { draftAppeal, fmtMoney } from '../lib/agents'

export default function Denials() {
  const { state, patchDenial, addReview, toast, logAudit, nextId } = useStore()
  const [busy, setBusy] = useState(null)
  const [open, setOpen] = useState(null)
  if (!state) return null

  const total = state.denials.filter((d) => d.status === 'Open').reduce((a, d) => a + d.amount, 0)

  const draft = async (d) => {
    setBusy(d.id)
    const item = await draftAppeal(d, nextId)
    addReview(item)
    patchDenial(d.id, { status: 'Draft ready' })
    logAudit('Drafted', `${item.id} ${item.title}`, 'Appeal drafted with citations', 'AI Agent')
    setBusy(null)
    toast('Appeal drafted. Find it in the review queue.')
  }

  return (
    <>
      <div className="page-head">
        <div><h2>Denial Appeal Agent</h2><p>ERA 835 denial codes explained in plain English, with an AI-drafted appeal and win probability.</p></div>
        <div className="pill bad" style={{ fontSize: 13, padding: '6px 14px' }}>{fmtMoney(total)} open</div>
      </div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Claim</th><th>Payer</th><th>Amount</th><th>Reason</th><th>Win chance</th><th>Status</th><th /></tr></thead>
            <tbody>
              {state.denials.map((d) => (
                <Fragment key={d.id}>
                  <tr style={{ cursor: 'pointer' }} onClick={() => setOpen(open === d.id ? null : d.id)}>
                    <td className="cell-main"><b>{d.patient}</b><small>{d.claim}</small></td>
                    <td>{d.payer}</td>
                    <td><b>{fmtMoney(d.amount)}</b></td>
                    <td className="cell-main"><b>{d.code}</b><small>{d.reason}</small></td>
                    <td style={{ minWidth: 130 }}>
                      <b style={{ fontSize: 13 }}>{d.win}%</b>
                      <div className={`meter ${d.win < 50 ? 'warn' : ''}`} style={{ marginTop: 4 }}><i style={{ width: `${d.win}%` }} /></div>
                    </td>
                    <td><StatusPill status={d.status} /></td>
                    <td onClick={(e) => e.stopPropagation()}>
                      {d.status === 'Open' && <button className="btn btn-primary btn-sm" onClick={() => draft(d)} disabled={busy === d.id}>{busy === d.id ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />} Draft appeal</button>}
                      {d.status === 'Draft ready' && <Link to="/app/review" className="btn btn-ghost btn-sm">Review</Link>}
                    </td>
                  </tr>
                  {open === d.id && (
                    <tr>
                      <td colSpan={7} style={{ background: 'var(--surface-2)' }}>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                          <Lightbulb size={18} color="var(--warn)" style={{ flexShrink: 0, marginTop: 2 }} />
                          <div><b>What this means:</b> {d.plain}</div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <p className="card-sub" style={{ marginTop: 12, marginBottom: 0 }}>Click any row to see the denial reason in plain English.</p>
      </div>
    </>
  )
}
