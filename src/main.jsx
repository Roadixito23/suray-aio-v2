import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/base.css'

const root = createRoot(document.getElementById('root'))

const missingEnv = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'].filter(
  (name) => !import.meta.env[name],
)

if (missingEnv.length > 0) {
  // Sin estas variables createClient() lanza un error y la app queda en blanco.
  root.render(
    <div style={{ padding: 24, fontFamily: 'sans-serif', maxWidth: 560, margin: '0 auto' }}>
      <h1>Falta configuración</h1>
      <p>
        No se definieron las variables de entorno: <code>{missingEnv.join(', ')}</code>.
      </p>
      <p>
        Agrégalas en Netlify (Site configuration → Environment variables) o en{' '}
        <code>.env.local</code> y vuelve a compilar.
      </p>
    </div>,
  )
} else {
  Promise.all([import('./App.jsx'), import('./shared/auth/AuthProvider.jsx')]).then(
    ([{ default: App }, { AuthProvider }]) => {
      root.render(
        <StrictMode>
          <AuthProvider>
            <App />
          </AuthProvider>
        </StrictMode>,
      )
    },
  )
}
