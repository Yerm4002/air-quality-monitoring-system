import { useState, useEffect } from 'react'
import { api } from '../../api.js'

const ROLE_LABELS = {
  admin:           'Administrator',
  data_admin:      'Admin podataka',
  station_manager: 'Upravljač postajom',
  verifier:        'Verifikator',
  authority:       'Nadležno tijelo',
}

const VALID_ROLES = Object.keys(ROLE_LABELS)

const EMPTY_FORM = { name: '', email: '', password: '', role: 'verifier' }

function UserManagement() {
  const [users,     setUsers]     = useState([])
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [editRole,  setEditRole]  = useState('')

  const [showAddForm, setShowAddForm]   = useState(false)
  const [addForm,     setAddForm]       = useState(EMPTY_FORM)
  const [addLoading,  setAddLoading]    = useState(false)
  const [addError,    setAddError]      = useState(null)
  const [addSuccess,  setAddSuccess]    = useState(null)

  useEffect(() => {
    api.get('/api/users')
      .then(data => { setUsers(data.users || []); setLoading(false) })
      .catch(() => { setError('Greška pri učitavanju korisnika'); setLoading(false) })
  }, [])

  const handleRoleSave = async (id) => {
    try {
      const data = await api.put(`/api/auth/users/${id}/role`, { role: editRole })
      setUsers(prev => prev.map(u => u.id === id ? { ...u, role: data.user?.role ?? editRole } : u))
      setEditingId(null)
    } catch {
      alert('Greška pri promjeni uloge')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Sigurno obrisati korisnika?')) return
    try {
      await api.del(`/api/users/${id}`)
      setUsers(prev => prev.filter(u => u.id !== id))
    } catch {
      alert('Greška pri brisanju korisnika')
    }
  }

  const handleAddSubmit = async (e) => {
    e.preventDefault()
    setAddLoading(true)
    setAddError(null)
    setAddSuccess(null)
    try {
      const data = await api.post('/api/auth/register', addForm)
      setUsers(prev => [...prev, data.user])
      setAddForm(EMPTY_FORM)
      setShowAddForm(false)
      setAddSuccess(`Korisnik "${addForm.name}" uspješno dodan.`)
    } catch (err) {
      setAddError(err.message || 'Greška pri dodavanju korisnika')
    } finally {
      setAddLoading(false)
    }
  }

  if (loading) return <div className="um-loading">Učitavanje korisnika…</div>
  if (error)   return <div className="um-error">{error}</div>

  return (
    <div className="um-wrap">
      <div className="um-toolbar">
        <h2 className="um-title">Upravljanje korisnicima</h2>
        <button className="um-btn um-btn--primary" onClick={() => { setShowAddForm(v => !v); setAddError(null); setAddSuccess(null) }}>
          {showAddForm ? '✕ Odustani' : '+ Dodaj korisnika'}
        </button>
      </div>

      {addSuccess && <div className="um-alert um-alert--success">{addSuccess}</div>}

      {showAddForm && (
        <div className="um-form-card">
          <h3 className="um-form-title">Novi korisnik</h3>
          {addError && <div className="um-alert um-alert--error">{addError}</div>}
          <form onSubmit={handleAddSubmit} className="um-form">
            <div className="um-form-row">
              <div className="um-field">
                <label>Ime i prezime</label>
                <input
                  type="text"
                  value={addForm.name}
                  onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="npr. Amir Hodžić"
                  required
                />
              </div>
              <div className="um-field">
                <label>Email adresa</label>
                <input
                  type="email"
                  value={addForm.email}
                  onChange={e => setAddForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="amir@email.ba"
                  required
                />
              </div>
            </div>
            <div className="um-form-row">
              <div className="um-field">
                <label>Lozinka</label>
                <input
                  type="password"
                  value={addForm.password}
                  onChange={e => setAddForm(f => ({ ...f, password: e.target.value }))}
                  placeholder="Minimalno 8 znakova"
                  minLength={8}
                  required
                />
              </div>
              <div className="um-field">
                <label>Uloga</label>
                <select
                  value={addForm.role}
                  onChange={e => setAddForm(f => ({ ...f, role: e.target.value }))}
                >
                  {VALID_ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </select>
              </div>
            </div>
            <div className="um-form-actions">
              <button type="submit" className="um-btn um-btn--primary" disabled={addLoading}>
                {addLoading ? 'Dodavanje…' : 'Dodaj korisnika'}
              </button>
              <button type="button" className="um-btn um-btn--ghost" onClick={() => { setShowAddForm(false); setAddError(null) }}>
                Odustani
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="um-table-card">
        <table className="um-table">
          <thead>
            <tr>
              <th>Ime</th>
              <th>E-mail</th>
              <th>Uloga</th>
              <th>Akcije</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 && (
              <tr><td colSpan={4} className="um-empty">Nema korisnika.</td></tr>
            )}
            {users.map(u => (
              <tr key={u.id}>
                <td className="um-name">{u.name}</td>
                <td className="um-email">{u.email}</td>
                <td>
                  {editingId === u.id ? (
                    <select
                      value={editRole}
                      onChange={e => setEditRole(e.target.value)}
                      className="um-role-select"
                    >
                      {VALID_ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                    </select>
                  ) : (
                    <span className="um-role-badge">{ROLE_LABELS[u.role] ?? u.role}</span>
                  )}
                </td>
                <td>
                  <div className="um-actions">
                    {editingId === u.id ? (
                      <>
                        <button className="um-btn um-btn--sm um-btn--success" onClick={() => handleRoleSave(u.id)}>Spremi</button>
                        <button className="um-btn um-btn--sm um-btn--ghost"   onClick={() => setEditingId(null)}>Odustani</button>
                      </>
                    ) : (
                      <button className="um-btn um-btn--sm um-btn--primary" onClick={() => { setEditingId(u.id); setEditRole(u.role) }}>
                        Promijeni ulogu
                      </button>
                    )}
                    <button className="um-btn um-btn--sm um-btn--danger" onClick={() => handleDelete(u.id)}>
                      Obriši
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default UserManagement
