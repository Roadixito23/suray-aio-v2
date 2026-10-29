import { useCallback, useRef } from 'react'
import { useUserData } from '../data/UserDataProvider.jsx'

// Misma firma que useLocalStorage, pero persistido por usuario en Supabase.
export function useUserStorage(key, initialValue) {
  const { data, get, set } = useUserData()
  const initialRef = useRef(initialValue)

  const stored = data[key]
  const value = stored === undefined ? initialRef.current : stored

  const setValue = useCallback(
    (next) => {
      const current = get(key)
      const prev = current === undefined ? initialRef.current : current
      set(key, typeof next === 'function' ? next(prev) : next)
    },
    [key, get, set],
  )

  return [value, setValue]
}
