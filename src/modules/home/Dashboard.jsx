import ModuleCard from './ModuleCard.jsx'
import Button from '../../shared/components/Button.jsx'
import { useAuth } from '../../shared/auth/AuthProvider.jsx'
import { useUserData } from '../../shared/data/UserDataProvider.jsx'
import styles from './Dashboard.module.css'

function Dashboard({ modules, onOpenModule }) {
  const { profile, signOut } = useAuth()
  const { flush } = useUserData()

  async function handleSignOut() {
    await flush()
    await signOut()
  }

  return (
    <main className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.heroInner}>
          <p className={styles.eyebrow}>Suray</p>
          <h1 className={styles.title}>Hola, {profile?.username} 👋</h1>
        </div>
      </div>

      <div className={styles.content}>
        <p className={styles.sectionLabel}>Módulos</p>
        <div className={styles.list}>
          {modules.map((module) => (
            <ModuleCard
              key={module.id}
              title={module.title}
              description={module.description}
              icon={module.icon}
              onOpen={() => onOpenModule(module.id)}
            />
          ))}
        </div>
        <Button variant="secondary" fullWidth onClick={handleSignOut}>
          Cerrar sesión
        </Button>
      </div>
    </main>
  )
}

export default Dashboard
