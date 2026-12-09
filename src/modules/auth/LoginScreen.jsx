import { useState } from 'react'
import FormField from '../../shared/components/FormField.jsx'
import Button from '../../shared/components/Button.jsx'
import { useAuth } from '../../shared/auth/AuthProvider.jsx'
import { getBackend } from '../../lib/backend/index.js'
import styles from './LoginScreen.module.css'

function LoginScreen() {
  const { signIn } = useAuth()
  const backend = getBackend()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    const { error: signInError } = await signIn(username, password)
    if (signInError) setError(signInError)
    setSubmitting(false)
  }

  return (
    <main className={styles.page}>
      <form className={styles.card} onSubmit={handleSubmit}>
        <p className={styles.eyebrow}>Suray</p>
        <h1 className={styles.title}>Iniciar sesión</h1>
        {backend.kind === 'local' && (
          <p className={styles.localNotice}>
            Modo local: los datos se guardan solo en este navegador. Usuario inicial:{' '}
            <strong>{backend.defaultAdmin.username}</strong> / <strong>{backend.defaultAdmin.password}</strong>
          </p>
        )}
        <FormField
          label="Usuario"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          required
        />
        <FormField
          label="Contraseña"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
        {error && <p className={styles.error} role="alert">{error}</p>}
        <Button type="submit" variant="primary" fullWidth disabled={submitting}>
          {submitting ? 'Ingresando…' : 'Ingresar'}
        </Button>
      </form>
    </main>
  )
}

export default LoginScreen
