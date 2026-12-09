import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { initBackend } from './lib/backend/index.js'
import './styles/tokens.css'
import './styles/base.css'

const root = createRoot(document.getElementById('root'))

Promise.all([
  initBackend(),
  import('./App.jsx'),
  import('./shared/auth/AuthProvider.jsx'),
]).then(([, { default: App }, { AuthProvider }]) => {
  root.render(
    <StrictMode>
      <AuthProvider>
        <App />
      </AuthProvider>
    </StrictMode>,
  )
})
