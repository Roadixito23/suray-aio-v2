import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import styles from './UserDataProvider.module.css'

const UserDataContext = createContext(null)
const SAVE_DELAY_MS = 500

export function UserDataProvider({ children }) {
  const { session } = useAuth()
  const userId = session?.user?.id

  const [data, setData] = useState({})
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState('idle') // idle | saving | error
  const [loadError, setLoadError] = useState(null)

  const dataRef = useRef({})
  const pendingRef = useRef(new Map()) // key -> value
  const timersRef = useRef(new Map()) // key -> timeout id
  const userIdRef = useRef(userId)
  userIdRef.current = userId

  useEffect(() => {
    let cancelled = false
    setReady(false)
    setLoadError(null)
    dataRef.current = {}
    setData({})
    if (!userId) return undefined

    supabase
      .from('user_data')
      .select('key, value')
      .eq('user_id', userId)
      .then(({ data: rows, error }) => {
        if (cancelled) return
        if (error) {
          setLoadError('No se pudieron cargar tus datos.')
          return
        }
        const map = Object.fromEntries(rows.map((row) => [row.key, row.value]))
        dataRef.current = map
        setData(map)
        setReady(true)
      })

    return () => {
      cancelled = true
    }
  }, [userId])

  const flush = useCallback(async () => {
    const uid = userIdRef.current
    timersRef.current.forEach((timer) => clearTimeout(timer))
    timersRef.current.clear()
    const entries = [...pendingRef.current.entries()]
    pendingRef.current.clear()
    if (!uid || entries.length === 0) return

    setStatus('saving')
    const now = new Date().toISOString()
    const { error } = await supabase
      .from('user_data')
      .upsert(entries.map(([key, value]) => ({ user_id: uid, key, value, updated_at: now })))
    if (error) {
      // Reencolar para reintentar con la próxima modificación o flush.
      entries.forEach(([key, value]) => {
        if (!pendingRef.current.has(key)) pendingRef.current.set(key, value)
      })
      setStatus('error')
    } else if (pendingRef.current.size === 0) {
      setStatus('idle')
    }
  }, [])

  const get = useCallback((key) => dataRef.current[key], [])

  const set = useCallback(
    (key, value) => {
      dataRef.current = { ...dataRef.current, [key]: value }
      setData(dataRef.current)
      pendingRef.current.set(key, value)
      setStatus('saving')
      clearTimeout(timersRef.current.get(key))
      timersRef.current.set(
        key,
        setTimeout(() => {
          timersRef.current.delete(key)
          flush()
        }, SAVE_DELAY_MS),
      )
    },
    [flush],
  )

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [flush])

  const value = useMemo(() => ({ data, get, set, flush }), [data, get, set, flush])

  if (loadError) {
    return (
      <div className={styles.center}>
        <p>{loadError}</p>
        <button type="button" onClick={() => window.location.reload()}>
          Reintentar
        </button>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className={styles.center}>
        <div className={styles.spinner} aria-label="Cargando" />
      </div>
    )
  }

  return (
    <UserDataContext.Provider value={value}>
      {children}
      {status !== 'idle' && (
        <div className={`${styles.status} ${status === 'error' ? styles.statusError : ''}`} role="status">
          {status === 'saving' ? 'Guardando…' : 'Error al guardar'}
        </div>
      )}
    </UserDataContext.Provider>
  )
}

export function useUserData() {
  const ctx = useContext(UserDataContext)
  if (!ctx) throw new Error('useUserData debe usarse dentro de UserDataProvider')
  return ctx
}
