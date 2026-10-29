// Uso: node --env-file=.env.local scripts/seed-admin.mjs
import { createClient } from '@supabase/supabase-js'

const USERNAME = 'admin'
const PASSWORD = 'admin2323'

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const { data: existing } = await supabase
  .from('profiles')
  .select('id')
  .eq('username', USERNAME)
  .maybeSingle()
if (existing) {
  console.log('El usuario admin ya existe; nada que hacer.')
  process.exit(0)
}

const { data, error } = await supabase.auth.admin.createUser({
  email: `${USERNAME}@suray.local`,
  password: PASSWORD,
  email_confirm: true,
})
if (error) throw error

const { error: profileError } = await supabase
  .from('profiles')
  .insert({ id: data.user.id, username: USERNAME, role: 'admin' })
if (profileError) {
  await supabase.auth.admin.deleteUser(data.user.id)
  throw profileError
}
console.log('Admin creado:', USERNAME)
