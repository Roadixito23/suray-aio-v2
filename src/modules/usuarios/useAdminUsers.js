import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'

async function callAdmin(body) {
  const { data, error } = await supabase.functions.invoke('admin-users', { body })
  if (error) {
    let message = 'No se pudo completar la operación'
    try {
      const payload = await error.context.json()
      if (payload?.error) message = payload.error
    } catch {
      // respuesta sin cuerpo JSON
    }
    throw new Error(message)
  }
  return data
}

export function useAdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      const data = await callAdmin({ action: 'list' })
      setUsers(data.users)
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const mutate = useCallback(
    async (body) => {
      await callAdmin(body)
      await refresh()
    },
    [refresh],
  )

  return {
    users,
    loading,
    error,
    createUser: (input) => mutate({ action: 'create', ...input }),
    updateUser: (id, input) => mutate({ action: 'update', id, ...input }),
    deleteUser: (id) => mutate({ action: 'delete', id }),
  }
}
