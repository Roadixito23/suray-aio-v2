import { useCallback, useEffect, useState } from 'react'
import { getBackend } from '../../lib/backend/index.js'

export function useAdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      setUsers(await getBackend().admin.list())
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
    async (operation) => {
      await operation(getBackend().admin)
      await refresh()
    },
    [refresh],
  )

  return {
    users,
    loading,
    error,
    createUser: (input) => mutate((admin) => admin.create(input)),
    updateUser: (id, input) => mutate((admin) => admin.update(id, input)),
    deleteUser: (id) => mutate((admin) => admin.remove(id)),
  }
}
