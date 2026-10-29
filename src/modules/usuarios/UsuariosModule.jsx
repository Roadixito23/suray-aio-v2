import { useState } from 'react'
import AppBar from '../../shared/components/AppBar.jsx'
import Fab from '../../shared/components/Fab.jsx'
import Modal from '../../shared/components/Modal.jsx'
import Button from '../../shared/components/Button.jsx'
import ConfirmDialog from '../../shared/components/ConfirmDialog.jsx'
import { useAdminUsers } from './useAdminUsers.js'
import UsuarioForm from './UsuarioForm.jsx'
import styles from './UsuariosModule.module.css'

function UsuariosModule({ onBack }) {
  const { users, loading, error, createUser, updateUser, deleteUser } = useAdminUsers()
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  async function handleCreate(data) {
    await createUser(data)
    setCreating(false)
  }

  async function handleUpdate(data) {
    await updateUser(editing.id, data)
    setEditing(null)
  }

  async function confirmDelete() {
    try {
      await deleteUser(deleting.id)
      setDeleteError('')
    } catch (e) {
      setDeleteError(e.message)
    }
    setDeleting(null)
  }

  return (
    <div className={styles.page}>
      <AppBar title="Usuarios" subtitle="Gestión de cuentas" onBack={onBack} />
      <div className={styles.content}>
        {loading && <p className={styles.muted}>Cargando…</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        {deleteError && <p className={styles.error} role="alert">{deleteError}</p>}
        <ul className={styles.list}>
          {users.map((user) => (
            <li key={user.id} className={styles.row}>
              <div className={styles.info}>
                <span className={styles.name}>{user.username}</span>
                <span className={styles.role}>
                  {user.role === 'admin' ? 'Administrador' : 'Usuario'}
                </span>
              </div>
              <Button variant="text" onClick={() => setEditing(user)}>Editar</Button>
              <Button variant="text" onClick={() => setDeleting(user)}>Borrar</Button>
            </li>
          ))}
        </ul>
      </div>

      <Fab label="Nuevo usuario" onClick={() => setCreating(true)} />

      {creating && (
        <Modal title="Nuevo usuario" onClose={() => setCreating(false)}>
          <UsuarioForm onSubmit={handleCreate} onCancel={() => setCreating(false)} />
        </Modal>
      )}
      {editing && (
        <Modal title="Editar usuario" onClose={() => setEditing(null)}>
          <UsuarioForm initial={editing} onSubmit={handleUpdate} onCancel={() => setEditing(null)} />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog
          title="Borrar usuario"
          message={`Se borrará "${deleting.username}" junto con todos sus datos. Esta acción no se puede deshacer.`}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  )
}

export default UsuariosModule
