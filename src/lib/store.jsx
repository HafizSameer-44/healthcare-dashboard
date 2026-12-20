import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { useAuth } from './auth'
import { supabase, isSupabaseConfigured } from './supabase'
import { seedEligibility, seedPriorAuth, seedDenials, seedReview, seedAudit } from './data'

const StoreContext = createContext(null)

const seed = () => ({
  eligibility: seedEligibility,
  priorAuth: seedPriorAuth,
  denials: seedDenials,
  review: seedReview,
  audit: seedAudit,
  recovered: 108000,
})

let idCounter = Date.now()
const nextId = (p) => `${p}-${(idCounter++).toString().slice(-6)}`

export function StoreProvider({ children }) {
  const { user } = useAuth()
  const [state, setState] = useState(null)
  const [toasts, setToasts] = useState([])
  const saveTimer = useRef(null)
  const stateRef = useRef(null)
  stateRef.current = state
  const key = user ? `claimpilot.state.${user.id}` : null

  // Load data
  useEffect(() => {
    if (!user) { setState(null); return }
    let cancelled = false
    ;(async () => {
      if (isSupabaseConfigured) {
        const [{ data: ws }, { data: au }] = await Promise.all([
          supabase.from('workspace_state').select('state').eq('user_id', user.id).maybeSingle(),
          supabase.from('audit_log').select('*').eq('user_id', user.id).order('ts', { ascending: false }).limit(200),
        ])
        if (cancelled) return
        const base = ws?.state || seed()
        const audit = au && au.length
          ? au.map((r) => ({ id: r.id, ts: r.ts, user: r.actor, action: r.action, target: r.target, detail: r.detail }))
          : base.audit
        setState({ ...base, audit })
        return
      }
      try {
        const saved = JSON.parse(localStorage.getItem(key) || 'null')
        if (!cancelled) setState(saved || seed())
      } catch {
        if (!cancelled) setState(seed())
      }
    })()
    return () => { cancelled = true }
  }, [user, key])

  // Save data (debounced)
  useEffect(() => {
    if (!state || !user) return
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      if (isSupabaseConfigured) {
        const { audit, ...rest } = state
        supabase.from('workspace_state').upsert({ user_id: user.id, state: rest, updated_at: new Date().toISOString() }).then(() => {})
      } else {
        localStorage.setItem(key, JSON.stringify(state))
      }
    }, 400)
    return () => clearTimeout(saveTimer.current)
  }, [state, user, key])

  const toast = useCallback((message, tone = 'success') => {
    const id = nextId('t')
    setToasts((t) => [...t, { id, message, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600)
  }, [])

  const logAudit = useCallback((action, target, detail, actor) => {
    const entry = { id: nextId('AU'), ts: new Date().toISOString(), user: actor || (user ? `${user.name} (${user.role})` : 'System'), action, target, detail }
    setState((s) => (s ? { ...s, audit: [entry, ...s.audit] } : s))
    if (isSupabaseConfigured && user) {
      supabase.from('audit_log').insert({ id: entry.id, user_id: user.id, ts: entry.ts, actor: entry.user, action, target, detail }).then(() => {})
    }
  }, [user])

  const decideReview = useCallback((id, decision, newDraft) => {
    const item = stateRef.current?.review.find((r) => r.id === id)
    if (!item) return
    const status = decision === 'Edited' ? 'Pending' : decision
    setState((s) => {
      const review = s.review.map((r) =>
        r.id === id ? { ...r, status, draft: newDraft ?? r.draft, decidedAt: status === 'Pending' ? r.decidedAt : new Date().toISOString() } : r
      )
      const next = { ...s, review }
      if (decision === 'Approved') {
        if (item.type === 'Denial Appeal') {
          next.recovered = s.recovered + Math.round(item.amount * (item.confidence / 100))
          next.denials = s.denials.map((d) => (item.title.includes(d.claim) ? { ...d, status: 'Appeal submitted' } : d))
        } else {
          next.priorAuth = s.priorAuth.map((p) => (item.title.includes(p.patient) ? { ...p, stage: 'Submitted' } : p))
        }
      }
      if (decision === 'Rejected' && item.type === 'Denial Appeal') {
        next.denials = s.denials.map((d) => (item.title.includes(d.claim) ? { ...d, status: 'Open' } : d))
      }
      return next
    })
    logAudit(decision, `${item.id} ${item.title}`, decision === 'Edited' ? 'Draft edited and saved' : `${decision} by staff`)
  }, [logAudit])

  const setEligibility = useCallback((id, patch) => {
    setState((s) => ({ ...s, eligibility: s.eligibility.map((e) => (e.id === id ? { ...e, ...patch } : e)) }))
  }, [])

  const moveAuth = useCallback((id, stage) => {
    setState((s) => ({ ...s, priorAuth: s.priorAuth.map((p) => (p.id === id ? { ...p, stage } : p)) }))
  }, [])

  const patchDenial = useCallback((id, patch) => {
    setState((s) => ({ ...s, denials: s.denials.map((d) => (d.id === id ? { ...d, ...patch } : d)) }))
  }, [])

  const addReview = useCallback((item) => {
    setState((s) => ({ ...s, review: [item, ...s.review] }))
  }, [])

  const resetDemo = useCallback(() => {
    const fresh = seed()
    setState(fresh)
    toast('Demo data reset')
  }, [toast])

  return (
    <StoreContext.Provider value={{ state, toasts, toast, logAudit, decideReview, setEligibility, moveAuth, patchDenial, addReview, resetDemo, nextId }}>
      {children}
    </StoreContext.Provider>
  )
}

export const useStore = () => useContext(StoreContext)
