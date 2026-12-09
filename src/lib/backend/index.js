// Adaptador de backend: la app solo habla con esta interfaz.
//
//   auth.getSession()               -> Promise<session | null>   (session = { user: { id } })
//   auth.onChange(cb)               -> unsubscribe()
//   auth.getProfile(userId)         -> Promise<{ id, username, role } | null>
//   auth.signIn(username, password) -> Promise<{ error: string | null }>
//   auth.signOut()                  -> Promise<void>
//   data.load(userId)               -> Promise<Record<key, value>>
//   data.save(userId, entries)      -> Promise<void>  (entries = [[key, value], ...])
//   admin.list() / create(input) / update(id, input) / remove(id)
//
// Se usa Supabase si están VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY;
// si no (o con VITE_BACKEND=local), se usa el modo local (localStorage del navegador).

let backend = null

export function selectedBackendKind() {
  const env = import.meta.env
  if (env.VITE_BACKEND === 'local') return 'local'
  if (env.VITE_BACKEND === 'supabase') return 'supabase'
  return env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY ? 'supabase' : 'local'
}

export async function initBackend() {
  if (backend) return backend
  const kind = selectedBackendKind()
  const mod =
    kind === 'supabase' ? await import('./supabaseBackend.js') : await import('./localBackend.js')
  backend = mod.createBackend()
  return backend
}

export function getBackend() {
  if (!backend) throw new Error('Backend no inicializado: llamá a initBackend() primero')
  return backend
}
