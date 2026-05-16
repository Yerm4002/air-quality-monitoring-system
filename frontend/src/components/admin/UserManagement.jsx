import { useState, useEffect } from 'react'
import { api } from '../../api.js'

const ROLE_LABELS = {
  admin:           'Administrator',
  data_admin:      'Administrator podataka',
  station_manager: 'Upravljač postajom',
  verifier:        'Verifikator',
  authority:       'Nadležno tijelo',
}

const VALID_ROLES = Object.keys(ROLE_LABELS)

function UserManagement() {
  const [users, setUsers]     = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [editingId, setEditingId]   = useState(null)
  const [editingRole, setEditingRole] = useState('')

  useEffect(() => {
    api.get('/api/users')
      .then(data => { setUsers(data.users || []); setLoading(false) })
      .catch(() => { setError('Greška pri učitavanju korisnika'); setLoading(false) })
  }, [])

  const handleRoleSave = async (id) => {
    try {
      const data = await api.put(`/api/auth/users/${id}/role`, { role: editingRole })
      setUsers(prev => prev.map(u => u.id === id ? data.user : u))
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

  if (loading) return <div style={{ padding: '20px' }}>Učitavanje...</div>
  if (error)   return <div style={{ padding: '20px', color: '#c0392b' }}>{error}</div>

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1a5491', marginBottom: '20px' }}>
        Upravljanje korisnicima
      </h2>
      <div style={{ background: 'white', borderRadius: '8px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f4f6f9' }}>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Ime</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>E-mail</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Uloga</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Akcije</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                <td style={{ padding: '10px', fontWeight: '600' }}>{u.name}</td>
                <td style={{ padding: '10px' }}>{u.email}</td>
                <td style={{ padding: '10px' }}>
                  {editingId === u.id ? (
                    <select
                      value={editingRole}
                      onChange={e => setEditingRole(e.target.value)}
                      style={{ padding: '4px 8px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}
                    >
                      {VALID_ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                    </select>
                  ) : (
                    <span style={{ padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '600', background: '#e8f0fe', color: '#1a5491' }}>
                      {ROLE_LABELS[u.role] ?? u.role}
                    </span>
                  )}
                </td>
                <td style={{ padding: '10px' }}>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {editingId === u.id ? (
                      <>
                        <button onClick={() => handleRoleSave(u.id)}
                          style={{ padding: '5px 10px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                          Spremi
                        </button>
                        <button onClick={() => setEditingId(null)}
                          style={{ padding: '5px 10px', background: '#f4f6f9', color: '#333', border: '1px solid #ddd', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                          Odustani
                        </button>
                      </>
                    ) : (
                      <button onClick={() => { setEditingId(u.id); setEditingRole(u.role) }}
                        style={{ padding: '5px 10px', background: '#1a5491', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                        Promijeni ulogu
                      </button>
                    )}
                    <button onClick={() => handleDelete(u.id)}
                      style={{ padding: '5px 10px', background: '#c0392b', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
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
