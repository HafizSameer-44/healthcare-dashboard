import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { useAuth } from './auth'
import { supabase, isSupabaseConfigured } from './supabase'
import { sampleData } from './data'
import { uid } from './agents'

const StoreContext = createContext(null)

const EMPTY = { eligibility: [], priorAuth: [], denials: [], review: [], audit: [] }
const TABLES = { eligibility: 'eligibility', priorAuth: 'prior_auths', denials: 'denials', review: 'review_items' }
const NUM = ['amount', 'deductible', 'deductibleMet', 'coinsurance', 'copay']

const snake = (k) => k.replace(/[A-Z]/g, (m) => '_' + m.toLowerCase())
const camel = (k) => k.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
const toDb = (row, userId) => {
  const o = { user_id: userId }
  for (const [k, v] of Object.entries(row)) if (v !== undefined) o[snake(k)] = v
  return o
}
const fromDb = (row) => {
  const o = {}
  for (const [k, v] of Object.entries(row)) {
    if (k === 'user_id') continue
    o[camel(k)] = v
  }
  for (const k of NUM) if (k in o) o[k] = Number(o[k])
  return o
}

export function StoreProvider({ children }) {
  const { user } = useAuth()
  const [state, setState] = useState(null)
  const [toasts, setToasts] = useState([])
  const [dbError, setDbError] = useState('')
  const stateRef = useRef(null)
  const saveTimer = useRef(null)
  stateRef.current = state
  const userId = user?.id
  const localKey = userId ? `claimpilot.data.${userId}` : null

  const toast = useCallback((message, tone = 'success') => {
    const id = uid('t')
    setToasts((t) => [...t, { id, message, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800)
  }, [])

  // ---------- Load ----------
  useEffect(() => {
    if (!userId) { setState(null); return }
    let cancelled = false
    ;(async () => {
      if (isSupabaseConfigured) {
        const q = (t, order) => supabase.from(t).select('*').eq('user_id', userId).order(order, { ascending: false })
        const res = await Promise.all([q('eligibility', 'created_at'), q('prior_auths', 'created_at'), q('denials', 'created_at'), q('review_items', 'created_at'), q('audit_log', 'ts').limit(500)])
        if (cancelled) return
        const err = res.find((r) => r.error)
        if (err) { setDbError(err.error.message); setState(EMPTY); return }
        setDbError('')
        const [e, p, d, r, a] = res.map((x) => (x.data || []).map(fromDb))
        setState({ eligibility: e, priorAuth: p, denials: d, review: r, audit: a })
        return
      }
      try {
        const saved = JSON.parse(localStorage.getItem(localKey) || 'null')
        if (!cancelled) setState(saved || EMPTY)
      } catch { if (!cancelled) setState(EMPTY) }
    })()
    return () => { cancelled = true }
  }, [userId, localKey])

  // Demo mode: save whole state in this browser
  useEffect(() => {
    if (isSupabaseConfigured || !state || !localKey) return
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => localStorage.setItem(localKey, JSON.stringify(state)), 300)
    return () => clearTimeout(saveTimer.current)
  }, [state, localKey])

  const dbFail = useCallback((error) => { if (error) toast(`Could not save: ${error.message}`, 'bad') }, [toast])

  // ---------- Basic row operations ----------
  const save = useCallback(async (key, row) => {
    setState((s) => {
      const exists = s[key].some((r) => r.id === row.id)
      return { ...s, [key]: exists ? s[key].map((r) => (r.id === row.id ? row : r)) : [row, ...s[key]] }
    })
    if (isSupabaseConfigured) {
      const { error } = await supabase.from(TABLES[key]).upsert(toDb(row, userId))
      dbFail(error)
    }
  }, [userId, dbFail])

  const patch = useCallback((key, id, changes) => {
    const cur = stateRef.current?.[key].find((r) => r.id === id)
    if (cur) return save(key, { ...cur, ...changes })
  }, [save])

  const remove = useCallback(async (key, id) => {
    setState((s) => ({ ...s, [key]: s[key].filter((r) => r.id !== id) }))
    if (isSupabaseConfigured) {
      const { error } = await supabase.from(TABLES[key]).delete().eq('user_id', userId).eq('id', id)
      dbFail(error)
    }
  }, [userId, dbFail])

  const logAudit = useCallback(async (action, target, detail, actor) => {
    const entry = { id: uid('AU'), ts: new Date().toISOString(), actor: actor || (user ? `${user.name} (${user.role})` : 'System'), action, target, detail }
    setState((s) => (s ? { ...s, audit: [entry, ...s.audit] } : s))
    if (isSupabaseConfigured && userId) {
      const { error } = await supabase.from('audit_log').insert(toDb(entry, userId))
      dbFail(error)
    }
  }, [user, userId, dbFail])

  // ---------- Review decisions (with side effects on linked records) ----------
  const decideReview = useCallback(async (id, decision, newDraft) => {
    const s = stateRef.current
    const item = s?.review.find((r) => r.id === id)
    if (!item) return
    const status = decision === 'Edited' ? 'Pending' : decision
    await save('review', { ...item, status, draft: newDraft ?? item.draft, decidedAt: status === 'Pending' ? item.decidedAt ?? null : new Date().toISOString() })
    if (item.type === 'Denial Appeal') {
      const d = s.denials.find((x) => x.id === item.refId)
      if (d && decision === 'Approved') await save('denials', { ...d, status: 'Appeal submitted' })
      if (d && decision === 'Rejected') await save('denials', { ...d, status: 'Open' })
    } else {
      const p = s.priorAuth.find((x) => x.id === item.refId)
      if (p && decision === 'Approved') await save('priorAuth', { ...p, stage: 'Submitted' })
      if (p && decision === 'Rejected') await save('priorAuth', { ...p, stage: 'Drafting' })
    }
    logAudit(decision, `${item.id} ${item.title}`, decision === 'Edited' ? 'Draft edited and saved' : `${decision} by staff`)
  }, [save, logAudit])

  // ---------- Bulk: sample data ----------
  const bulkUpsert = useCallback(async (key, rows) => {
    if (!rows.length) return
    setState((s) => ({ ...s, [key]: [...rows, ...s[key].filter((r) => !rows.some((n) => n.id === r.id))] }))
    if (isSupabaseConfigured) {
      const { error } = await supabase.from(TABLES[key]).upsert(rows.map((r) => toDb(r, userId)))
      dbFail(error)
    }
  }, [userId, dbFail])

  const loadSample = useCallback(async () => {
    const d = sampleData()
    for (const k of Object.keys(TABLES)) await bulkUpsert(k, d[k])
    logAudit('Loaded', 'Sample data', 'Fake sample records added to the workspace')
    toast('Sample data loaded')
  }, [bulkUpsert, logAudit, toast])

  const clearData = useCallback(async (onlySample) => {
    setState((s) => {
      const next = { ...s }
      for (const k of Object.keys(TABLES)) next[k] = onlySample ? s[k].filter((r) => !r.sample) : []
      return next
    })
    if (isSupabaseConfigured) {
      for (const t of Object.values(TABLES)) {
        let q = supabase.from(t).delete().eq('user_id', userId)
        if (onlySample) q = q.eq('sample', true)
        dbFail((await q).error)
      }
    }
    logAudit('Cleared', onlySample ? 'Sample data' : 'All workspace data', onlySample ? 'Sample records removed' : 'All records removed')
    toast(onlySample ? 'Sample data removed' : 'Workspace cleared')
  }, [userId, dbFail, logAudit, toast])

  const exportAll = useCallback(() => {
    const blob = new Blob([JSON.stringify(stateRef.current, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'claimpilot-export.json'
    a.click()
    toast('Workspace exported')
  }, [toast])

  return (
    <StoreContext.Provider value={{ state, toasts, toast, dbError, save, patch, remove, logAudit, decideReview, loadSample, clearData, exportAll }}>
      {children}
    </StoreContext.Provider>
  )
}

export const useStore = () => useContext(StoreContext)
