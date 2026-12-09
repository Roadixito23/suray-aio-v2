import { createClient } from '@supabase/supabase-js'

const EMAIL_DOMAIN = 'suray.local'

export function createBackend() {
  const supabase = createClient(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  )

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

  return {
    kind: 'supabase',

    auth: {
      async getSession() {
        const { data } = await supabase.auth.getSession()
        return data.session
      },
      onChange(cb) {
        const { data } = supabase.auth.onAuthStateChange((_event, session) => cb(session))
        return () => data.subscription.unsubscribe()
      },
      async getProfile(userId) {
        const { data } = await supabase
          .from('profiles')
          .select('id, username, role')
          .eq('id', userId)
          .maybeSingle()
        return data
      },
      async signIn(username, password) {
        const { error } = await supabase.auth.signInWithPassword({
          email: `${username}@${EMAIL_DOMAIN}`,
          password,
        })
        if (!error) return { error: null }
        const invalid = error.status === 400 || /invalid login/i.test(error.message)
        return {
          error: invalid
            ? 'Usuario o contraseña incorrectos'
            : 'No se pudo iniciar sesión. Intentá de nuevo.',
        }
      },
      async signOut() {
        await supabase.auth.signOut()
      },
    },

    data: {
      async load(userId) {
        const { data, error } = await supabase
          .from('user_data')
          .select('key, value')
          .eq('user_id', userId)
        if (error) throw error
        return Object.fromEntries(data.map((row) => [row.key, row.value]))
      },
      async save(userId, entries) {
        const now = new Date().toISOString()
        const { error } = await supabase
          .from('user_data')
          .upsert(entries.map(([key, value]) => ({ user_id: userId, key, value, updated_at: now })))
        if (error) throw error
      },
    },

    admin: {
      list: () => callAdmin({ action: 'list' }).then((d) => d.users),
      create: (input) => callAdmin({ action: 'create', ...input }),
      update: (id, input) => callAdmin({ action: 'update', id, ...input }),
      remove: (id) => callAdmin({ action: 'delete', id }),
    },
  }
}
