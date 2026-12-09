import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getBackend } from '../../lib/backend/index.js'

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
    const { auth } = getBackend()
    auth.getSession().then((initial) => {
      setSession(initial)
      if (!initial) setLoading(false)
    })
    return auth.onChange((nextSession) => {
      setSession(nextSession)
      if (!nextSession) {
        setProfile(null)
        setLoading(false)
      }
    })
  }, [])

  const userId = session?.user?.id

  useEffect(() => {
    if (!userId) return undefined
    let cancelled = false
    getBackend()
      .auth.getProfile(userId)
      .then((data) => {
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
    return getBackend().auth.signIn(normalized, password)
  }, [])

  const signOut = useCallback(() => getBackend().auth.signOut(), [])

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
