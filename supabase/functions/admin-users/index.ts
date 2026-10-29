import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const USERNAME_RE = /^[a-z0-9._-]{3,32}$/
const EMAIL_DOMAIN = 'suray.local'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

const fail = (message: string, status = 400) => json({ error: message }, status)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return fail('Método no permitido', 405)

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  )

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) return fail('No autenticado', 401)
  const { data: caller, error: callerError } = await admin.auth.getUser(token)
  if (callerError || !caller.user) return fail('No autenticado', 401)

  const { data: callerProfile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', caller.user.id)
    .maybeSingle()
  if (callerProfile?.role !== 'admin') return fail('Acceso denegado', 403)

  let body: Record<string, any>
  try {
    body = await req.json()
  } catch {
    return fail('JSON inválido')
  }

  const normalizeUsername = (value: unknown) => String(value ?? '').trim().toLowerCase()
  const validUsername = (u: string) => USERNAME_RE.test(u)
  const validPassword = (p: unknown) => typeof p === 'string' && p.length >= 6
  const validRole = (r: unknown) => r === 'admin' || r === 'user'

  async function adminCount() {
    const { count } = await admin
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'admin')
    return count ?? 0
  }

  async function usernameTaken(username: string, exceptId?: string) {
    const { data } = await admin.from('profiles').select('id').eq('username', username).maybeSingle()
    return !!data && data.id !== exceptId
  }

  switch (body.action) {
    case 'list': {
      const { data, error } = await admin
        .from('profiles')
        .select('id, username, role, created_at')
        .order('created_at')
      if (error) return fail(error.message, 500)
      return json({ users: data })
    }

    case 'create': {
      const username = normalizeUsername(body.username)
      const role = body.role ?? 'user'
      if (!validUsername(username)) return fail('Usuario inválido (3-32: letras, números, . _ -)')
      if (!validPassword(body.password)) return fail('La contraseña debe tener al menos 6 caracteres')
      if (!validRole(role)) return fail('Rol inválido')
      if (await usernameTaken(username)) return fail('Ese usuario ya existe', 409)

      const { data, error } = await admin.auth.admin.createUser({
        email: `${username}@${EMAIL_DOMAIN}`,
        password: body.password,
        email_confirm: true,
      })
      if (error || !data.user) return fail(error?.message ?? 'No se pudo crear', 500)

      const { error: profileError } = await admin
        .from('profiles')
        .insert({ id: data.user.id, username, role })
      if (profileError) {
        await admin.auth.admin.deleteUser(data.user.id)
        return fail(profileError.message, 500)
      }
      return json({ user: { id: data.user.id, username, role } }, 201)
    }

    case 'update': {
      const id = String(body.id ?? '')
      const { data: target } = await admin
        .from('profiles')
        .select('id, username, role')
        .eq('id', id)
        .maybeSingle()
      if (!target) return fail('Usuario no encontrado', 404)

      const authPatch: Record<string, unknown> = {}
      const profilePatch: Record<string, unknown> = {}

      if (body.username !== undefined) {
        const username = normalizeUsername(body.username)
        if (!validUsername(username)) return fail('Usuario inválido (3-32: letras, números, . _ -)')
        if (await usernameTaken(username, id)) return fail('Ese usuario ya existe', 409)
        if (username !== target.username) {
          authPatch.email = `${username}@${EMAIL_DOMAIN}`
          authPatch.email_confirm = true
          profilePatch.username = username
        }
      }
      if (body.password) {
        if (!validPassword(body.password)) return fail('La contraseña debe tener al menos 6 caracteres')
        authPatch.password = body.password
      }
      if (body.role !== undefined && body.role !== target.role) {
        if (!validRole(body.role)) return fail('Rol inválido')
        if (target.role === 'admin' && (await adminCount()) <= 1) {
          return fail('No se puede quitar el rol al último administrador', 409)
        }
        profilePatch.role = body.role
      }

      if (Object.keys(authPatch).length) {
        const { error } = await admin.auth.admin.updateUserById(id, authPatch)
        if (error) return fail(error.message, 500)
      }
      if (Object.keys(profilePatch).length) {
        const { error } = await admin.from('profiles').update(profilePatch).eq('id', id)
        if (error) return fail(error.message, 500)
      }
      return json({ ok: true })
    }

    case 'delete': {
      const id = String(body.id ?? '')
      const { data: target } = await admin
        .from('profiles')
        .select('id, role')
        .eq('id', id)
        .maybeSingle()
      if (!target) return fail('Usuario no encontrado', 404)
      if (target.role === 'admin' && (await adminCount()) <= 1) {
        return fail('No se puede borrar al último administrador', 409)
      }
      const { error } = await admin.auth.admin.deleteUser(id)
      if (error) return fail(error.message, 500)
      return json({ ok: true })
    }

    default:
      return fail('Acción desconocida')
  }
})
