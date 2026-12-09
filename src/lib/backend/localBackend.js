// Backend local: usuarios, sesión y datos guardados en el localStorage del navegador.
// Sirve para usar la app sin Supabase (demo, pruebas, un solo dispositivo).
// Los datos NO se sincronizan entre dispositivos ni navegadores.

const PREFIX = 'suray.local.'
const USERS_KEY = `${PREFIX}users`
const SESSION_KEY = `${PREFIX}session`
const dataKey = (userId) => `${PREFIX}data.${userId}`

// Usuario inicial, el mismo que crea scripts/seed-admin.mjs en Supabase.
export const DEFAULT_ADMIN = { username: 'admin', password: 'admin2323' }

const USERNAME_RE = /^[a-z0-9._-]{3,32}$/
const normalizeUsername = (value) => String(value ?? '').trim().toLowerCase()
const validPassword = (p) => typeof p === 'string' && p.length >= 6
const validRole = (r) => r === 'admin' || r === 'user'

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

const writeJson = (key, value) => localStorage.setItem(key, JSON.stringify(value))

function newId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

async function hashPassword(password, salt) {
  const input = `${salt}:${password}`
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  // Contexto no seguro (http por IP): sin WebCrypto, hash simple no criptográfico.
  let h = 0
  for (const ch of input) h = (Math.imul(31, h) + ch.charCodeAt(0)) | 0
  return `weak:${h >>> 0}`
}

async function makeUser({ username, password, role }) {
  const salt = newId()
  return {
    id: newId(),
    username,
    role,
    created_at: new Date().toISOString(),
    salt,
    passwordHash: await hashPassword(password, salt),
  }
}

const publicUser = ({ id, username, role, created_at }) => ({ id, username, role, created_at })

export function createBackend() {
  const listeners = new Set()

  const getUsers = () => readJson(USERS_KEY, [])
  const setUsers = (users) => writeJson(USERS_KEY, users)

  async function ensureSeeded() {
    if (getUsers().length > 0) return
    setUsers([await makeUser({ ...DEFAULT_ADMIN, role: 'admin' })])
  }
  const seeded = ensureSeeded()

  function currentSession() {
    const userId = readJson(SESSION_KEY, null)
    if (!userId || !getUsers().some((u) => u.id === userId)) return null
    return { user: { id: userId } }
  }

  const emit = () => {
    const session = currentSession()
    listeners.forEach((cb) => cb(session))
  }

  // Mantener sincronizadas otras pestañas abiertas.
  window.addEventListener('storage', (event) => {
    if (event.key === SESSION_KEY || event.key === USERS_KEY) emit()
  })

  function requireAdmin() {
    const session = currentSession()
    const me = session && getUsers().find((u) => u.id === session.user.id)
    if (me?.role !== 'admin') throw new Error('Acceso denegado')
  }

  const adminCount = (users) => users.filter((u) => u.role === 'admin').length
  const usernameTaken = (users, username, exceptId) =>
    users.some((u) => u.username === username && u.id !== exceptId)

  return {
    kind: 'local',
    defaultAdmin: DEFAULT_ADMIN,

    auth: {
      async getSession() {
        await seeded
        return currentSession()
      },
      onChange(cb) {
        listeners.add(cb)
        return () => listeners.delete(cb)
      },
      async getProfile(userId) {
        const user = getUsers().find((u) => u.id === userId)
        return user ? { id: user.id, username: user.username, role: user.role } : null
      },
      async signIn(username, password) {
        await seeded
        const user = getUsers().find((u) => u.username === username)
        if (!user || (await hashPassword(password, user.salt)) !== user.passwordHash) {
          return { error: 'Usuario o contraseña incorrectos' }
        }
        writeJson(SESSION_KEY, user.id)
        emit()
        return { error: null }
      },
      async signOut() {
        localStorage.removeItem(SESSION_KEY)
        emit()
      },
    },

    data: {
      async load(userId) {
        return readJson(dataKey(userId), {})
      },
      async save(userId, entries) {
        const current = readJson(dataKey(userId), {})
        for (const [key, value] of entries) current[key] = value
        writeJson(dataKey(userId), current)
      },
    },

    admin: {
      async list() {
        requireAdmin()
        return getUsers()
          .map(publicUser)
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
      },

      async create(input) {
        requireAdmin()
        const users = getUsers()
        const username = normalizeUsername(input.username)
        const role = input.role ?? 'user'
        if (!USERNAME_RE.test(username)) throw new Error('Usuario inválido (3-32: letras, números, . _ -)')
        if (!validPassword(input.password)) throw new Error('La contraseña debe tener al menos 6 caracteres')
        if (!validRole(role)) throw new Error('Rol inválido')
        if (usernameTaken(users, username)) throw new Error('Ese usuario ya existe')
        const user = await makeUser({ username, password: input.password, role })
        setUsers([...users, user])
        return { user: publicUser(user) }
      },

      async update(id, input) {
        requireAdmin()
        const users = getUsers()
        const target = users.find((u) => u.id === id)
        if (!target) throw new Error('Usuario no encontrado')
        const next = { ...target }

        if (input.username !== undefined) {
          const username = normalizeUsername(input.username)
          if (!USERNAME_RE.test(username)) throw new Error('Usuario inválido (3-32: letras, números, . _ -)')
          if (usernameTaken(users, username, id)) throw new Error('Ese usuario ya existe')
          next.username = username
        }
        if (input.password) {
          if (!validPassword(input.password)) throw new Error('La contraseña debe tener al menos 6 caracteres')
          next.salt = newId()
          next.passwordHash = await hashPassword(input.password, next.salt)
        }
        if (input.role !== undefined && input.role !== target.role) {
          if (!validRole(input.role)) throw new Error('Rol inválido')
          if (target.role === 'admin' && adminCount(users) <= 1) {
            throw new Error('No se puede quitar el rol al último administrador')
          }
          next.role = input.role
        }

        setUsers(users.map((u) => (u.id === id ? next : u)))
        emit()
        return { ok: true }
      },

      async remove(id) {
        requireAdmin()
        const users = getUsers()
        const target = users.find((u) => u.id === id)
        if (!target) throw new Error('Usuario no encontrado')
        if (target.role === 'admin' && adminCount(users) <= 1) {
          throw new Error('No se puede borrar al último administrador')
        }
        setUsers(users.filter((u) => u.id !== id))
        localStorage.removeItem(dataKey(id))
        emit()
        return { ok: true }
      },
    },
  }
}
