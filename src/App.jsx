import { useState } from 'react'
import Dashboard from './modules/home/Dashboard.jsx'
import LoginScreen from './modules/auth/LoginScreen.jsx'
import { MODULES } from './modules/index.js'
import { useAuth } from './shared/auth/AuthProvider.jsx'
import { UserDataProvider } from './shared/data/UserDataProvider.jsx'

function Home() {
  const { profile } = useAuth()
  const [activeModuleId, setActiveModuleId] = useState(null)
  const modules = MODULES.filter((module) => !module.adminOnly || profile?.role === 'admin')
  const activeModule = modules.find((module) => module.id === activeModuleId)

  if (activeModule) {
    const { Component } = activeModule
    return <Component onBack={() => setActiveModuleId(null)} />
  }

  return <Dashboard modules={modules} onOpenModule={setActiveModuleId} />
}

function App() {
  const { session, profile, loading } = useAuth()

  if (loading) return null
  if (!session || !profile) return <LoginScreen />

  return (
    <UserDataProvider>
      <Home />
    </UserDataProvider>
  )
}

export default App
