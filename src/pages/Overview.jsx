import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { DollarSign, AlertOctagon, Trophy, Inbox, Bot, Loader2, AlertTriangle, ArrowRight, Check, Rocket } from 'lucide-react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Legend } from 'recharts'
import { CountUp } from '../components/ui'
import { useStore } from '../lib/store'
import { useAuth } from '../lib/auth'
import { draftAppeal, runEligibilityCheck, fmtMoney } from '../lib/agents'

const tip = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 13, color: 'var(--text)' }

export default function Overview() {
  const { state, save, patch, logAudit, toast, loadSample } = useStore()
  const { user } = useAuth()
  const [running, setRunning] = useState(false)

  const m = useMemo(() => {
    if (!state) return null
    const d = state.denials
    const won = d.filter((x) => x.status === 'Won')
    const lost = d.filter((x) => x.status === 'Lost')
    const open = d.filter((x) => ['Open', 'Draft ready'].includes(x.status))
    const byPayer = {}
    d.forEach((x) => {
      const k = x.payer || 'Other'
      byPayer[k] ||= { payer: k, denied: 0, won: 0 }
      byPayer[k].denied += 1
      if (x.status === 'Won') byPayer[k].won += 1
    })
    // activity: audit entries per day for the last 7 days
    const days = Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(); dt.setHours(0, 0, 0, 0); dt.setDate(dt.getDate() - (6 - i))
      return { key: dt.toDateString(), label: dt.toLocaleDateString('en-US', { weekday: 'short' }), actions: 0 }
    })
    state.audit.forEach((a) => { const hit = days.find((x) => x.key === new Date(a.ts).toDateString()); if (hit) hit.actions += 1 })
    return {
      recovered: won.reduce((a, x) => a + x.amount, 0),
      openAmount: open.reduce((a, x) => a + x.amount, 0),
      winRate: won.length + lost.length ? Math.round((won.length / (won.length + lost.length)) * 100) : null,
      pending: state.review.filter((r) => r.status === 'Pending'),
      byPayer: Object.values(byPayer), days,
    }
  }, [state])
  if (!state) return null

  const empty = !state.eligibility.length && !state.priorAuth.length && !state.denials.length
  const atRisk = [
    ...state.eligibility.filter((e) => e.status !== 'Active').map((e) => ({ k: e.id, bad: e.status === 'Inactive', title: `${e.patient}: ${e.status}`, sub: e.note || 'Check coverage before the visit', to: '/app/eligibility' })),
    ...state.denials.filter((d) => d.status === 'Open' && d.win < 50).map((d) => ({ k: d.id, bad: true, title: `${d.claim}: low appeal odds`, sub: `${fmtMoney(d.amount)} at risk, ${d.reason}`, to: '/app/denials' })),
    ...state.priorAuth.filter((p) => (p.missing || []).length && p.stage !== 'Approved').map((p) => ({ k: p.id, bad: false, title: `${p.patient}: ${p.missing.length} item(s) missing`, sub: p.item, to: '/app/prior-auth' })),
  ].slice(0, 5)

  const checklist = [
    { label: 'Add a patient to track coverage', done: state.eligibility.length > 0, to: '/app/eligibility' },
    { label: 'Add a denied claim', done: state.denials.length > 0, to: '/app/denials' },
    { label: 'Draft an appeal from chart notes', done: state.review.length > 0, to: '/app/denials' },
    { label: 'Approve or reject a draft', done: state.review.some((r) => r.status !== 'Pending'), to: '/app/review' },
  ]
  const doneCount = checklist.filter((c) => c.done).length

  const draftAll = async () => {
    setRunning(true)
    try {
      const todo = state.denials.filter((d) => d.status === 'Open')
      for (const d of todo) {
        const item = await draftAppeal(d, '')
        await save('review', item)
        await patch('denials', d.id, { status: 'Draft ready' })
        logAudit('Drafted', `${item.id} ${item.title}`, 'Appeal drafted with placeholders', 'ClaimPilot Assistant')
      }
      for (const e of state.eligibility) await save('eligibility', await runEligibilityCheck(e))
      toast(todo.length ? `${todo.length} appeal draft(s) added to your review queue` : 'Nothing new to draft')
    } finally { setRunning(false) }
  }

  const kpis = [
    { label: 'Revenue recovered', icon: DollarSign, value: m.recovered, prefix: '$', note: 'Appeals marked Won' },
    { label: 'Open denials', icon: AlertOctagon, value: m.openAmount, prefix: '$', note: 'Still to appeal' },
    { label: 'Appeal win rate', icon: Trophy, value: m.winRate ?? 0, suffix: m.winRate === null ? '' : '%', na: m.winRate === null, note: 'Won of decided appeals' },
    { label: 'Waiting for review', icon: Inbox, value: m.pending.length, note: 'Drafts for you to approve' },
  ]

  return (
    <>
      <div className="page-head"><div><h2>Welcome back, {user.name.split(' ')[0]}</h2><p>{user.clinic} · here is where your revenue cycle stands.</p></div></div>

      {(empty || doneCount < checklist.length) && (
        <div className="card">
          <div className="card-title"><Rocket size={16} style={{ verticalAlign: -3, color: 'var(--primary)' }} /> Getting started · {doneCount} of {checklist.length}</div>
          <div className="meter" style={{ margin: '10px 0 14px' }}><i style={{ width: `${(doneCount / checklist.length) * 100}%` }} /></div>
          <div className="checklist">
            {checklist.map((c) => (
              <div key={c.label} className={`check ${c.done ? 'done' : ''}`}>
                <span className="dot">{c.done && <Check size={14} strokeWidth={3} />}</span><span>{c.label}</span>
                {!c.done && <Link to={c.to}>Start <ArrowRight size={13} style={{ verticalAlign: -2 }} /></Link>}
              </div>
            ))}
          </div>
          {empty && <button className="btn btn-ghost" style={{ marginTop: 14 }} onClick={loadSample}>Or load fake sample data to explore</button>}
        </div>
      )}

      <div className="card overnight">
        <h3><span className="pulse-dot" /> &nbsp;Your assistant is ready</h3>
        <p>It drafts appeals and packets. You review the draft next to its evidence and decide.</p>
        <div className="overnight-stats">
          <div><b><CountUp value={m.pending.length} /></b><span>drafts waiting for you</span></div>
          <div><b><CountUp value={state.denials.filter((d) => d.status === 'Open').length} /></b><span>denials with no draft yet</span></div>
          <div><b><CountUp value={m.pending.reduce((a, r) => a + r.amount, 0)} prefix="$" /></b><span>in appeals ready</span></div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', position: 'relative', zIndex: 1 }}>
          <Link to="/app/review" className="btn">Open review queue <ArrowRight size={16} /></Link>
          <button className="btn" onClick={draftAll} disabled={running}>{running ? <Loader2 size={16} className="spin" /> : <Bot size={16} />} {running ? 'Drafting...' : 'Draft all open appeals'}</button>
        </div>
      </div>

      <div className="kpi-grid">
        {kpis.map((k, i) => (
          <motion.div key={k.label} className="kpi" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
            <div className="kpi-top">{k.label}<span className="kpi-ic"><k.icon size={18} /></span></div>
            <div className="kpi-val">{k.na ? '-' : <CountUp value={k.value} prefix={k.prefix} suffix={k.suffix} />}</div>
            <div className="kpi-delta" style={{ color: 'var(--muted)' }}>{k.note}</div>
          </motion.div>
        ))}
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card-title">Your activity, last 7 days</div>
          <div className="card-sub">Actions recorded in your audit log</div>
          <div style={{ height: 250 }}>
            <ResponsiveContainer>
              <AreaChart data={m.days}>
                <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0d9488" stopOpacity={0.4} /><stop offset="100%" stopColor="#0d9488" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} width={30} allowDecimals={false} />
                <Tooltip contentStyle={tip} formatter={(v) => [v, 'Actions']} />
                <Area type="monotone" dataKey="actions" stroke="#0d9488" strokeWidth={2.5} fill="url(#g1)" animationDuration={1200} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <div className="card-title"><AlertTriangle size={16} style={{ verticalAlign: -3, color: 'var(--warn)' }} /> Needs attention</div>
          <div className="card-sub">Fix these first</div>
          <div className="risk-list">
            {atRisk.map((r) => (
              <Link key={r.k} to={r.to} className={`risk ${r.bad ? 'bad' : ''}`}><div><b>{r.title}</b><small>{r.sub}</small></div><ArrowRight size={16} color="var(--muted)" /></Link>
            ))}
            {!atRisk.length && <p style={{ color: 'var(--muted)' }}>{empty ? 'Nothing to show yet.' : 'Nothing at risk. Nice work.'}</p>}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Denials and appeals won by payer</div>
        <div className="card-sub">Based on the denials in your workspace</div>
        {m.byPayer.length ? (
          <div style={{ height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={m.byPayer}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="payer" stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} width={30} allowDecimals={false} />
                <Tooltip contentStyle={tip} cursor={{ fill: 'var(--surface-2)' }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="denied" name="Denied" fill="#2563eb" radius={[6, 6, 0, 0]} animationDuration={1000} />
                <Bar dataKey="won" name="Appeals won" fill="#0d9488" radius={[6, 6, 0, 0]} animationDuration={1000} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <p style={{ color: 'var(--muted)', padding: '30px 0', textAlign: 'center' }}>Add a denied claim to see this chart.</p>}
      </div>
    </>
  )
}
