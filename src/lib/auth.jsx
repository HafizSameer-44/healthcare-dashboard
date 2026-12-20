import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase, isSupabaseConfigured } from './supabase'

const AuthContext = createContext(null)
const USERS_KEY = 'claimpilot.demo.users'
const SESSION_KEY = 'claimpilot.demo.session'

async function hash(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

const readUsers = () => {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]') } catch { return [] }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isSupabaseConfigured) {
      supabase.auth.getSession().then(({ data }) => {
        setUser(normalize(data.session?.user))
        setLoading(false)
      })
      const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
        setUser(normalize(session?.user))
      })
      return () => sub.subscription.unsubscribe()
    }
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
      setUser(s)
    } catch { /* ignore */ }
    setLoading(false)
  }, [])

  const signUp = useCallback(async ({ name, email, password, role, clinic }) => {
    if (isSupabaseConfigured) {
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: name, role, clinic } },
      })
      if (error) throw error
      // If email confirmation is on, there is no session yet.
      return { needsConfirmation: !data.session }
    }
    const users = readUsers()
    if (users.some((u) => u.email === email.toLowerCase())) throw new Error('An account with this email already exists.')
    const record = { id: crypto.randomUUID(), name, email: email.toLowerCase(), role, clinic, pw: await hash(password) }
    localStorage.setItem(USERS_KEY, JSON.stringify([...users, record]))
    const session = { id: record.id, name, email: record.email, role, clinic }
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    setUser(session)
    return { needsConfirmation: false }
  }, [])

  const signIn = useCallback(async ({ email, password }) => {
    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      return
    }
    const rec = readUsers().find((u) => u.email === email.toLowerCase())
    if (!rec || rec.pw !== (await hash(password))) throw new Error('Incorrect email or password.')
    const session = { id: rec.id, name: rec.name, email: rec.email, role: rec.role, clinic: rec.clinic }
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    setUser(session)
  }, [])

  const signInDemo = useCallback(() => {
    // One-click guest session. Works in Demo Mode only.
    const session = { id: 'demo-guest', name: 'Dana Whitfield', email: 'demo@claimpilot.app', role: 'Biller', clinic: 'Riverbend Family Clinic' }
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    setUser(session)
  }, [])

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) await supabase.auth.signOut()
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signInDemo, signOut, isDemo: !isSupabaseConfigured }}>
      {children}
    </AuthContext.Provider>
  )
}

function normalize(u) {
  if (!u) return null
  const m = u.user_metadata || {}
  return { id: u.id, name: m.full_name || u.email.split('@')[0], email: u.email, role: m.role || 'Biller', clinic: m.clinic || 'My Clinic' }
}

export const useAuth = () => useContext(AuthContext)
