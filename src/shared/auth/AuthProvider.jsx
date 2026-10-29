import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase.js'

const AuthContext = createContext(null)

export const USERNAME_PATTERN = /^[a-z0-9._-]{3,32}$/

export function normalizeUsername(value) {
  return String(value ?? '').trim().toLowerCase()
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (!data.session) setLoading(false)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (!nextSession) {
        setProfile(null)
        setLoading(false)
      }
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id

  useEffect(() => {
    if (!userId) return undefined
    let cancelled = false
    supabase
      .from('profiles')
      .select('id, username, role')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return
        setProfile(data)
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const signIn = useCallback(async (username, password) => {
    const normalized = normalizeUsername(username)
    if (!USERNAME_PATTERN.test(normalized)) {
      return { error: 'Usuario o contraseña incorrectos' }
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: `${normalized}@suray.local`,
      password,
    })
    if (error) {
      const invalid = error.status === 400 || /invalid login/i.test(error.message)
      return { error: invalid ? 'Usuario o contraseña incorrectos' : 'No se pudo iniciar sesión. Intentá de nuevo.' }
    }
    return { error: null }
  }, [])

  const signOut = useCallback(() => supabase.auth.signOut(), [])

  const value = useMemo(
    () => ({ session, profile, loading, signIn, signOut }),
    [session, profile, loading, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
