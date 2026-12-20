import { Fragment, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, X, Pencil, Save, PartyPopper, FileText, ClipboardCheck } from 'lucide-react'
import { StatusPill } from '../components/ui'
import { useStore } from '../lib/store'
import { fmtMoney, fmtTime } from '../lib/agents'

const CITE = /(\([^)]*p\. ?\d+[^)]*\))/g
const pageNo = (s) => (s.match(/p\. ?(\d+)/) || [])[1]

export default function ReviewQueue() {
  const { state, decideReview, toast } = useStore()
  const [tab, setTab] = useState('Pending')
  const [riskFirst, setRiskFirst] = useState(true)
  const [selId, setSelId] = useState(null)
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const [hl, setHl] = useState(null)

  const list = useMemo(() => {
    if (!state) return []
    const rows = state.review.filter((r) => (tab === 'Pending' ? r.status === 'Pending' : r.status !== 'Pending'))
    return [...rows].sort((a, b) => (riskFirst && tab === 'Pending' ? a.confidence - b.confidence : 0))
  }, [state, tab, riskFirst])

  if (!state) return null
  const sel = list.find((r) => r.id === selId) || list[0]
  const pendingCount = state.review.filter((r) => r.status === 'Pending').length

  const pick = (id) => { setSelId(id); setEditing(false); setHl(null) }
  const decide = (decision) => {
    decideReview(sel.id, decision, editing ? text : undefined)
    setEditing(false)
    setSelId(null)
    toast(decision === 'Approved' ? 'Approved and logged' : decision === 'Rejected' ? 'Rejected and logged' : 'Edits saved', decision === 'Rejected' ? 'bad' : 'success')
  }
  const startEdit = () => { setText(sel.draft); setEditing(true) }
  const saveEdit = () => { decideReview(sel.id, 'Edited', text); setEditing(false); toast('Edits saved') }
  const confTone = (c) => (c >= 90 ? 'ok' : c >= 75 ? 'warn' : 'bad')

  return (
    <>
      <div className="page-head">
        <div><h2>Staff Review Queue</h2><p>The AI never sends anything. You decide. Low-confidence items are shown first.</p></div>
        <div className="chip-row">
          <button className={`chip ${tab === 'Pending' ? 'on' : ''}`} onClick={() => { setTab('Pending'); setSelId(null) }}>Pending ({pendingCount})</button>
          <button className={`chip ${tab === 'Done' ? 'on' : ''}`} onClick={() => { setTab('Done'); setSelId(null) }}>Decided</button>
        </div>
      </div>

      {!list.length ? (
        <div className="card empty">
          <PartyPopper size={40} />
          <h3>{tab === 'Pending' ? 'Queue is clear' : 'No decisions yet'}</h3>
          <p>{tab === 'Pending' ? 'Run the agents from the Command Center to get new drafts.' : 'Approved and rejected items appear here.'}</p>
        </div>
      ) : (
        <div className="review-layout">
          <div>
            {tab === 'Pending' && (
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: 'var(--muted)', marginBottom: 10 }}>
                <input type="checkbox" checked={riskFirst} onChange={(e) => setRiskFirst(e.target.checked)} /> Riskiest first
              </label>
            )}
            <div className="queue">
              <AnimatePresence initial={false}>
                {list.map((r) => (
                  <motion.button layout key={r.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className={`q-item ${sel?.id === r.id ? 'sel' : ''}`} onClick={() => pick(r.id)}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      {r.type === 'Denial Appeal' ? <FileText size={15} color="var(--primary)" /> : <ClipboardCheck size={15} color="var(--accent)" />}
                      <b>{r.title}</b>
                    </div>
                    <div className="q-meta"><span>{r.payer}{r.amount ? ` · ${fmtMoney(r.amount)}` : ''}</span>{r.status === 'Pending' ? <span className={`pill ${confTone(r.confidence)}`}>{r.confidence}%</span> : <StatusPill status={r.status} />}</div>
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {sel && (
            <div className="card" key={sel.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
                <div>
                  <h3 style={{ fontSize: 18 }}>{sel.title}</h3>
                  <p className="card-sub" style={{ margin: 0 }}>{sel.type} · {sel.payer}{sel.decidedAt ? ` · decided ${fmtTime(sel.decidedAt)}` : ''}</p>
                </div>
                <span className={`conf pill ${confTone(sel.confidence)}`}>AI confidence {sel.confidence}%</span>
              </div>

              <div className="split">
                <div>
                  <div className="card-title">AI draft {editing && <span className="pill info">editing</span>}</div>
                  {editing ? (
                    <textarea className="paper" rows={14} value={text} onChange={(e) => setText(e.target.value)} />
                  ) : (
                    <div className="paper">
                      {sel.draft.split(CITE).map((part, i) =>
                        /^\([^)]*p\. ?\d+[^)]*\)$/.test(part) ? (
                          <mark key={i} style={{ background: 'var(--primary-soft)', color: 'var(--primary-600)', borderRadius: 5, padding: '1px 4px', cursor: 'pointer', fontWeight: 600 }} onClick={() => setHl(pageNo(part))}>{part}</mark>
                        ) : <Fragment key={i}>{part}</Fragment>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <div className="card-title">Chart evidence</div>
                  <p className="card-sub" style={{ marginBottom: 10 }}>Click a citation in the draft to highlight its proof.</p>
                  {sel.evidence.map((e, i) => (
                    <div key={i} className={`ev ${hl && pageNo(e.page) === hl ? 'hl' : ''}`}>
                      <b>{e.page}</b><p>{e.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {sel.status === 'Pending' ? (
                <div className="action-bar">
                  <button className="btn btn-ok" onClick={() => decide('Approved')}><Check size={16} /> Approve</button>
                  {editing ? (
                    <button className="btn btn-ghost" onClick={saveEdit}><Save size={16} /> Save edits</button>
                  ) : (
                    <button className="btn btn-ghost" onClick={startEdit}><Pencil size={16} /> Edit</button>
                  )}
                  <button className="btn btn-bad" onClick={() => decide('Rejected')}><X size={16} /> Reject</button>
                  <small style={{ color: 'var(--muted)', marginLeft: 'auto' }}>Every action is written to the audit log.</small>
                </div>
              ) : (
                <div className="action-bar"><StatusPill status={sel.status} /><small style={{ color: 'var(--muted)' }}>This decision is recorded in the audit log.</small></div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  )
}
