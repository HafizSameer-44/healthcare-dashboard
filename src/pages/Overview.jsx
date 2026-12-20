import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { DollarSign, TrendingDown, Clock, Timer, Bot, Loader2, AlertTriangle, ArrowRight } from 'lucide-react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Legend, LineChart, Line } from 'recharts'
import { CountUp } from '../components/ui'
import { useStore } from '../lib/store'
import { useAuth } from '../lib/auth'
import { kpiSeries, denialsByPayer } from '../lib/data'
import { runEligibilityCheck, draftAppeal, fmtMoney } from '../lib/agents'

const tip = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 13, color: 'var(--text)' }

export default function Overview() {
  const { state, toast, setEligibility, patchDenial, addReview, logAudit, nextId } = useStore()
  const { user } = useAuth()
  const [running, setRunning] = useState(false)
  if (!state) return null

  const pending = state.review.filter((r) => r.status === 'Pending')
  const decided = state.review.filter((r) => r.status !== 'Pending')
  const approved = decided.filter((r) => r.status === 'Approved').length
  const approvalRate = decided.length ? Math.round((approved / decided.length) * 100) : 86
  const atRisk = [
    ...state.eligibility.filter((e) => e.status !== 'Active').map((e) => ({ k: e.id, bad: e.status === 'Inactive', title: `${e.patient}: ${e.status}`, sub: e.note || 'Check coverage before the visit', to: '/app/eligibility' })),
    ...state.denials.filter((d) => d.status === 'Open' && d.win < 50).map((d) => ({ k: d.id, bad: true, title: `${d.claim}: low appeal odds`, sub: `${fmtMoney(d.amount)} at risk, ${d.reason}`, to: '/app/denials' })),
    ...state.priorAuth.filter((p) => p.missing.length && p.stage !== 'Approved').slice(0, 2).map((p) => ({ k: p.id, bad: false, title: `${p.patient}: ${p.missing.length} item(s) missing`, sub: p.item, to: '/app/prior-auth' })),
  ].slice(0, 5)

  const runAgents = async () => {
    setRunning(true)
    try {
      let created = 0
      for (const e of state.eligibility) {
        const next = await runEligibilityCheck(e)
        setEligibility(e.id, next)
      }
      for (const d of state.denials.filter((x) => x.status === 'Open').slice(0, 2)) {
        const item = await draftAppeal(d, nextId)
        addReview(item)
        patchDenial(d.id, { status: 'Draft ready' })
        logAudit('Drafted', `${item.id} ${item.title}`, 'Appeal drafted with citations', 'AI Agent')
        created++
      }
      logAudit('Checked', `Eligibility batch (${state.eligibility.length} patients)`, 'Coverage re-verified', 'AI Agent')
      toast(`Agents finished: ${state.eligibility.length} checks, ${created} new drafts in your queue`)
    } finally {
      setRunning(false)
    }
  }

  const kpis = [
    { label: 'Revenue recovered', icon: DollarSign, value: state.recovered, prefix: '$', delta: '+18% vs last month' },
    { label: 'Denial rate', icon: TrendingDown, value: 7.4, suffix: '%', decimals: 1, delta: 'Down from 14.2% in Jan' },
    { label: 'Days in A/R', icon: Clock, value: 31, delta: '9 days faster than before' },
    { label: 'Hours saved', icon: Timer, value: 312, delta: `${approvalRate}% approval rate` },
  ]
  const trend = kpiSeries.months.map((m, i) => ({ m, recovered: kpiSeries.recovered[i], rate: kpiSeries.denialRate[i] }))

  return (
    <>
      <div className="page-head">
        <div><h2>Good evening, {user.name.split(' ')[0]}</h2><p>Here is how your revenue cycle looks right now.</p></div>
      </div>

      <div className="card overnight">
        <h3><span className="pulse-dot" /> &nbsp;AI worked overnight</h3>
        <p>Your agents prepared drafts and checked coverage so your team can start with approvals.</p>
        <div className="overnight-stats">
          <div><b><CountUp value={pending.length} /></b><span>drafts waiting for you</span></div>
          <div><b><CountUp value={state.eligibility.length} /></b><span>coverage checks done</span></div>
          <div><b><CountUp value={pending.reduce((a, r) => a + r.amount, 0)} prefix="$" /></b><span>in appeals ready</span></div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', position: 'relative', zIndex: 1 }}>
          <Link to="/app/review" className="btn">Open review queue <ArrowRight size={16} /></Link>
          <button className="btn" onClick={runAgents} disabled={running}>{running ? <Loader2 size={16} className="spin" /> : <Bot size={16} />} {running ? 'Agents working...' : 'Run agents now'}</button>
        </div>
      </div>

      <div className="kpi-grid">
        {kpis.map((k, i) => (
          <motion.div key={k.label} className="kpi" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
            <div className="kpi-top">{k.label}<span className="kpi-ic"><k.icon size={18} /></span></div>
            <div className="kpi-val"><CountUp value={k.value} prefix={k.prefix} suffix={k.suffix} decimals={k.decimals} /></div>
            <div className="kpi-delta up">{k.delta}</div>
          </motion.div>
        ))}
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card-title">Revenue recovered by month</div>
          <div className="card-sub">In thousands of dollars</div>
          <div style={{ height: 270 }}>
            <ResponsiveContainer>
              <AreaChart data={trend}>
                <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0d9488" stopOpacity={0.4} /><stop offset="100%" stopColor="#0d9488" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="m" stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} width={34} />
                <Tooltip contentStyle={tip} formatter={(v) => [`$${v}K`, 'Recovered']} />
                <Area type="monotone" dataKey="recovered" stroke="#0d9488" strokeWidth={2.5} fill="url(#g1)" animationDuration={1400} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-title"><AlertTriangle size={16} style={{ verticalAlign: -3, color: 'var(--warn)' }} /> Claims at risk</div>
          <div className="card-sub">Fix these first</div>
          <div className="risk-list">
            {atRisk.map((r) => (
              <Link key={r.k} to={r.to} className={`risk ${r.bad ? 'bad' : ''}`}><div><b>{r.title}</b><small>{r.sub}</small></div><ArrowRight size={16} color="var(--muted)" /></Link>
            ))}
            {!atRisk.length && <p style={{ color: 'var(--muted)' }}>Nothing at risk. Nice work.</p>}
          </div>
        </div>
      </div>

      <div className="equal-col">
        <div className="card">
          <div className="card-title">Denials and appeals won by payer</div>
          <div className="card-sub">Last 90 days</div>
          <div style={{ height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={denialsByPayer}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="payer" stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} width={30} />
                <Tooltip contentStyle={tip} cursor={{ fill: 'var(--surface-2)' }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="denied" name="Denied" fill="#2563eb" radius={[6, 6, 0, 0]} animationDuration={1200} />
                <Bar dataKey="won" name="Appeals won" fill="#0d9488" radius={[6, 6, 0, 0]} animationDuration={1200} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <div className="card-title">Denial rate trend</div>
          <div className="card-sub">Percent of claims denied</div>
          <div style={{ height: 250 }}>
            <ResponsiveContainer>
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="m" stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted)" fontSize={12} tickLine={false} axisLine={false} width={34} unit="%" domain={[0, 16]} />
                <Tooltip contentStyle={tip} formatter={(v) => [`${v}%`, 'Denial rate']} />
                <Line type="monotone" dataKey="rate" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 3 }} animationDuration={1400} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </>
  )
}
