import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase, isSupabaseConfigured } from './supabase'

const AuthContext = createContext(null)
const USERS_KEY = 'claimpilot.demo.users'
const SESSION_KEY = 'claimpilot.demo.session'
const DEFAULT_PREFS = { email: true, denial: true, lowconf: false }

async function hash(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}
const readUsers = () => { try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]') } catch { return [] } }
const writeUsers = (u) => localStorage.setItem(USERS_KEY, JSON.stringify(u))
const publicUser = (r) => r && ({ id: r.id, name: r.name, email: r.email, role: r.role, clinic: r.clinic, welcomed: !!r.welcomed, prefs: r.prefs || DEFAULT_PREFS, createdAt: r.createdAt })

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [setupError, setSetupError] = useState('')

  const loadProfile = useCallback(async (u) => {
    if (!u) { setUser(null); return }
    const meta = u.user_metadata || {}
    const fallback = { id: u.id, email: u.email, name: meta.full_name || u.email.split('@')[0], clinic: meta.clinic || 'My Clinic', role: meta.role || 'Biller', welcomed: true, prefs: DEFAULT_PREFS, createdAt: u.created_at }
    let { data, error } = await supabase.from('profiles').select('*').eq('id', u.id).maybeSingle()
    if (error) { setSetupError(error.message); setUser(fallback); return }
    if (!data) {
      // Account created before the signup trigger existed: create the profile now.
      const ins = await supabase.from('profiles').insert({ id: u.id, full_name: fallback.name, clinic: fallback.clinic, role: fallback.role }).select().single()
      if (ins.error) { setSetupError(ins.error.message); setUser(fallback); return }
      data = ins.data
    }
    setSetupError('')
    setUser({ ...fallback, name: data.full_name || fallback.name, clinic: data.clinic || fallback.clinic, role: data.role || fallback.role, welcomed: data.welcomed, prefs: { ...DEFAULT_PREFS, ...(data.prefs || {}) }, createdAt: data.created_at || u.created_at })
  }, [])

  useEffect(() => {
    if (isSupabaseConfigured) {
      supabase.auth.getSession().then(async ({ data }) => {
        await loadProfile(data.session?.user)
        setLoading(false)
      })
      const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT') setUser(null)
        else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') setTimeout(() => loadProfile(session?.user), 0)
      })
      return () => sub.subscription.unsubscribe()
    }
    try {
      const id = localStorage.getItem(SESSION_KEY)
      setUser(publicUser(readUsers().find((u) => u.id === id)))
    } catch { /* ignore */ }
    setLoading(false)
  }, [loadProfile])

  const signUp = useCallback(async ({ name, email, password, role, clinic }) => {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: name, role, clinic }, emailRedirectTo: `${window.location.origin}/login` },
      })
      if (error) throw error
      // Supabase hides duplicate emails by returning a user with no identities.
      if (data.user && data.user.identities && data.user.identities.length === 0) throw new Error('An account with this email already exists. Try logging in.')
      return { needsConfirmation: !data.session }
    }
    const users = readUsers()
    if (users.some((u) => u.email === email.toLowerCase())) throw new Error('An account with this email already exists.')
    const rec = { id: crypto.randomUUID(), name, email: email.toLowerCase(), role, clinic, pw: await hash(password), welcomed: false, prefs: DEFAULT_PREFS, createdAt: new Date().toISOString() }
    writeUsers([...users, rec])
    localStorage.setItem(SESSION_KEY, rec.id)
    setUser(publicUser(rec))
    return { needsConfirmation: false }
  }, [])

  const signIn = useCallback(async ({ email, password }) => {
    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Incorrect email or password.' : error.message)
      return
    }
    const rec = readUsers().find((u) => u.email === email.toLowerCase())
    if (!rec || !rec.pw || rec.pw !== (await hash(password))) throw new Error('Incorrect email or password.')
    localStorage.setItem(SESSION_KEY, rec.id)
    setUser(publicUser(rec))
  }, [])

  const signInDemo = useCallback(() => {
    const users = readUsers()
    let rec = users.find((u) => u.id === 'demo-guest')
    if (!rec) {
      rec = { id: 'demo-guest', name: 'Dana Whitfield', email: 'demo@claimpilot.app', role: 'Biller', clinic: 'Riverbend Family Clinic', welcomed: false, prefs: DEFAULT_PREFS, createdAt: new Date().toISOString() }
      writeUsers([...users, rec])
    }
    localStorage.setItem(SESSION_KEY, rec.id)
    setUser(publicUser(rec))
  }, [])

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) await supabase.auth.signOut()
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
  }, [])

  const updateProfile = useCallback(async (patch) => {
    if (!user) return
    if (isSupabaseConfigured) {
      const row = {}
      if ('name' in patch) row.full_name = patch.name
      if ('clinic' in patch) row.clinic = patch.clinic
      if ('role' in patch) row.role = patch.role
      if ('welcomed' in patch) row.welcomed = patch.welcomed
      if ('prefs' in patch) row.prefs = patch.prefs
      const { error } = await supabase.from('profiles').update(row).eq('id', user.id)
      if (error) throw error
    } else {
      writeUsers(readUsers().map((u) => (u.id === user.id ? { ...u, ...patch } : u)))
    }
    setUser((u) => ({ ...u, ...patch }))
  }, [user])

  const resetPassword = useCallback(async (email) => {
    if (!isSupabaseConfigured) throw new Error('Password reset email needs Supabase. In Demo Mode, create a new account instead.')
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset` })
    if (error) throw error
  }, [])

  const changePassword = useCallback(async (password) => {
    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      return
    }
    const h = await hash(password)
    writeUsers(readUsers().map((u) => (u.id === user?.id ? { ...u, pw: h } : u)))
  }, [user])

  return (
    <AuthContext.Provider value={{ user, loading, setupError, signUp, signIn, signInDemo, signOut, updateProfile, resetPassword, changePassword, isDemo: !isSupabaseConfigured }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
