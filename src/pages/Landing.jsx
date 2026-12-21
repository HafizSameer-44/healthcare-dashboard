import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ShieldCheck, Moon, Sun, FileSearch, ClipboardCheck, FileText, Lock, CheckCircle2, Sparkles,
  Zap, ArrowRight, Clock, TrendingUp, Eye,
} from 'lucide-react'
import { Logo, useTheme } from '../components/ui'
import { useAuth } from '../lib/auth'

const fade = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.6 } } }

export default function Landing() {
  const [theme, toggle] = useTheme()
  const { user } = useAuth()
  return (
    <div className="landing">
      <header className="nav">
        <div className="nav-inner">
          <Logo />
          <nav className="nav-links">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="nav-actions">
            <button className="icon-btn" onClick={toggle} aria-label="Toggle theme">
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            {user ? (
              <Link to="/app" className="btn btn-primary">Open dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost">Log in</Link>
                <Link to="/signup" className="btn btn-primary">Get started free</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="container hero-grid">
          <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.12 } } }}>
            <motion.div variants={fade} className="eyebrow"><Sparkles size={14} /> AI-assisted revenue cycle for clinics</motion.div>
            <motion.h1 variants={fade}>Your AI billing team works overnight. <span>Your staff only approves.</span></motion.h1>
            <motion.p variants={fade} className="lead">
              ClaimPilot checks insurance, builds prior authorization packets and drafts denial appeals with page-cited proof. Every draft waits for a human click before it goes anywhere.
            </motion.p>
            <motion.div variants={fade} className="hero-cta">
              <Link to="/signup" className="btn btn-primary btn-lg">Start free <ArrowRight size={18} /></Link>
              <Link to="/login?demo=1" className="btn btn-ghost btn-lg">Try the live demo</Link>
            </motion.div>
            <motion.div variants={fade} className="trust">
              <span><ShieldCheck size={16} /> Built for compliance workflows</span>
              <span><Lock size={16} /> Your data stays private to you</span>
              <span><Eye size={16} /> Full audit trail</span>
            </motion.div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.94, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.25 }} style={{ position: 'relative' }}>
            <div className="mock">
              <div className="mock-bar"><i /><i /><i /></div>
              <div className="mock-kpis">
                <div className="mock-kpi"><small>Recovered</small><b>$108K</b></div>
                <div className="mock-kpi"><small>Denial rate</small><b>7.4%</b></div>
                <div className="mock-kpi"><small>Hours saved</small><b>312</b></div>
              </div>
              <div className="mock-row"><span>Appeal: Frank Delgado</span><span className="pill ok">92% confidence</span></div>
              <div className="mock-row"><span>CPAP packet: Walter Hughes</span><span className="pill warn">Needs review</span></div>
              <div className="mock-row"><span>Eligibility batch (8 patients)</span><span className="pill info">Checked</span></div>
              <div className="mock-row"><span>MRI packet: Carlos Mendes</span><span className="pill ok">Ready</span></div>
            </div>
            <motion.div className="float-chip" style={{ top: -18, right: -10 }} animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3.4 }}>
              <CheckCircle2 size={16} color="#15803d" /> 9 of 10 criteria met
            </motion.div>
            <motion.div className="float-chip" style={{ bottom: -16, left: -16 }} animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 3.8 }}>
              <Zap size={16} color="#2563eb" /> Draft ready in seconds
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section className="container" style={{ paddingBottom: 20 }}>
        <div className="stats-band">
          <div><b>Overnight</b><span>drafts ready before staff arrive</span></div>
          <div><b>3 agents</b><span>eligibility, auth, appeals</span></div>
          <div><b>100%</b><span>human approved</span></div>
          <div><b>0</b><span>claims sent without approval</span></div>
        </div>
      </section>

      <section className="section" id="features">
        <div className="container">
          <div className="section-head">
            <h2>Three agents. One calm dashboard.</h2>
            <p>They sit on top of the software you already use. No rip and replace.</p>
          </div>
          <div className="grid-3">
            {[
              [FileSearch, 'Eligibility Agent', 'Checks coverage 72 hours before each visit and pulls deductibles, co-insurance and co-pays so front desk staff are never surprised.'],
              [ClipboardCheck, 'Prior Authorization Agent', 'Reads notes, labs and imaging, matches them to payer rules and fills the full packet. Shows exactly which criterion is missing.'],
              [FileText, 'Denial Appeal Agent', 'Reads the denial code, finds the proof in the chart and drafts a citation-backed appeal with a win-probability score.'],
              [Eye, 'Side-by-side review queue', 'AI draft on the left, highlighted chart proof on the right. Approve, edit or reject in one click.'],
              [Lock, 'Immutable audit log', 'Every action is recorded with who, what and when. Export it for compliance reviews.'],
              [TrendingUp, 'Revenue command center', 'Money recovered, denial rate, days in A/R and claims at risk, all live on one screen.'],
            ].map(([Icon, title, text], i) => (
              <motion.div key={title} className="feature" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}>
                <div className="ic"><Icon size={22} /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="how" style={{ background: 'var(--surface-2)' }}>
        <div className="container">
          <div className="section-head"><h2>From messy paperwork to one click</h2><p>A simple loop that your team can trust.</p></div>
          <div className="steps">
            {[
              ['Ingest', 'Reads billing files, clinical PDFs and payer policy rules.'],
              ['Reason', 'Maps evidence to CPT, ICD-10 and HCPCS codes with page citations.'],
              ['Review', 'Staff compare the draft with highlighted proof side by side.'],
              ['Approve', 'One click sends it on. Everything is logged.'],
            ].map(([t, d]) => (
              <div className="step" key={t}><h4>{t}</h4><p>{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="pricing">
        <div className="container">
          <div className="section-head"><h2>Simple pricing</h2><p>Start free in demo mode. Upgrade when you connect real workflows.</p></div>
          <div className="pricing">
            <div className="plan">
              <h3>Starter</h3>
              <div className="price">Free <small>demo workspace</small></div>
              <ul>
                {['All dashboard screens', 'Sample data to explore', 'Review queue and audit log'].map((x) => <li key={x}><CheckCircle2 size={16} />{x}</li>)}
              </ul>
              <Link to="/signup" className="btn btn-ghost">Create account</Link>
            </div>
            <div className="plan featured">
              <span className="tag">Most popular</span>
              <h3>Single Agent</h3>
              <div className="price">$15K+ <small>one-time build</small></div>
              <ul>
                {['One agent of your choice', 'Deployed in your private cloud', 'EHR / clearinghouse hookup', 'Staff training'].map((x) => <li key={x}><CheckCircle2 size={16} />{x}</li>)}
              </ul>
              <Link to="/signup" className="btn btn-primary">Talk to us</Link>
            </div>
            <div className="plan">
              <h3>Full Suite</h3>
              <div className="price">$45K+ <small>one-time build</small></div>
              <ul>
                {['All three agents', 'Custom payer rule tuning', 'Monthly retainer available', '24/7 monitoring'].map((x) => <li key={x}><CheckCircle2 size={16} />{x}</li>)}
              </ul>
              <Link to="/signup" className="btn btn-ghost">Talk to us</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="faq" style={{ paddingTop: 20 }}>
        <div className="container">
          <div className="section-head"><h2>Questions</h2></div>
          <div className="faq">
            {[
              ['Does the AI submit anything on its own?', 'No. Every packet and letter waits in the review queue for a staff member to approve, edit or reject.'],
              ['Do you replace our EHR?', 'No. ClaimPilot works on top of your current workflow.'],
              ['Where does patient data live?', 'In a production setup the whole pipeline runs inside your own private cloud. This demo uses fake sample data only.'],
              ['Can I try it without paying?', 'Yes. Create a free account or open the live demo.'],
            ].map(([q, a]) => (
              <details key={q}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="container" style={{ paddingBottom: 70 }}>
        <div className="cta-box">
          <Clock size={30} color="var(--primary)" />
          <h2>Give your billing team their evenings back</h2>
          <p>Explore the full dashboard with sample data in under a minute.</p>
          <Link to="/signup" className="btn btn-primary btn-lg">Start free <ArrowRight size={18} /></Link>
        </div>
      </section>

      <footer className="footer">
        <div className="container footer-inner">
          <Logo size={16} />
          <span>Demo product with fake sample data. Not for real patient information.</span>
          <span>&copy; 2026 ClaimPilot</span>
        </div>
      </footer>
    </div>
  )
}
