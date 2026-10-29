import { useState } from 'react'
import FormField from '../../shared/components/FormField.jsx'
import Button from '../../shared/components/Button.jsx'
import { USERNAME_PATTERN, normalizeUsername } from '../../shared/auth/AuthProvider.jsx'

function UsuarioForm({ initial, onSubmit, onCancel }) {
  const editing = Boolean(initial)
  const [username, setUsername] = useState(initial?.username ?? '')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState(initial?.role ?? 'user')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const normalized = normalizeUsername(username)
    if (!USERNAME_PATTERN.test(normalized)) {
      setError('Usuario inválido: 3 a 32 caracteres (letras, números, . _ -)')
      return
    }
    if ((!editing || password) && password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await onSubmit({ username: normalized, role, ...(password ? { password } : {}) })
    } catch (e) {
      setError(e.message)
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <FormField
        label="Usuario"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        autoCapitalize="none"
        required
      />
      <FormField
        label={editing ? 'Nueva contraseña (opcional)' : 'Contraseña'}
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="new-password"
        required={!editing}
      />
      <FormField as="select" label="Rol" value={role} onChange={(e) => setRole(e.target.value)}>
        <option value="user">Usuario</option>
        <option value="admin">Administrador</option>
      </FormField>
      {error && <p role="alert" style={{ margin: 0, color: 'var(--color-error)' }}>{error}</p>}
      <div style={{ display: 'flex', gap: '0.6rem' }}>
        <Button type="button" variant="secondary" fullWidth onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" fullWidth disabled={submitting}>
          {submitting ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>
    </form>
  )
}

export default UsuarioForm
