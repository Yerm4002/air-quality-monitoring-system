import { useState } from 'react'

const MOCK_USERS = [
  { id: 1, name: 'Merima Prcanovic', email: 'merima@iskz.ba', role: 'admin' },
  { id: 2, name: 'Lejla Kukuruzovic', email: 'lejla@iskz.ba', role: 'verifier' },
  { id: 3, name: 'Ibrahim Custovic', email: 'ibrahim@iskz.ba', role: 'station_manager' },
  { id: 4, name: 'Test Admin', email: 'admin@test.com', role: 'admin' },
]

const VALID_ROLES = ['admin', 'data_admin', 'station_manager', 'verifier', 'authority']

function UserManagement() {
  const [users, setUsers] = useState(MOCK_USERS)
  const [editingId, setEditingId] = useState(null)
  const [newRole, setNewRole] = useState('')

  const roleStyle = (role) => {
    const styles = {
      admin: { background: '#E6F1FB', color: '#0C447C' },
      data_admin: { background: '#EAF3DE', color: '#27500A' },
      station_manager: { background: '#FAEEDA', color: '#633806' },
      verifier: { background: '#EEEDFE', color: '#3D1F8C' },
      authority: { background: '#FCEBEB', color: '#791F1F' },
    }
    return styles[role] || { background: '#f0f0f0', color: '#333' }
  }

  const handleRoleChange = (id) => {
    if (!newRole) return
    setUsers(prev => prev.map(u => u.id === id ? { ...u, role: newRole } : u))
    setEditingId(null)
    setNewRole('')
  }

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
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Email</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Rola</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Akcije</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                <td style={{ padding: '10px', fontWeight: '600' }}>{u.name}</td>
                <td style={{ padding: '10px', color: '#666' }}>{u.email}</td>
                <td style={{ padding: '10px' }}>
                  <span style={{ ...roleStyle(u.role), padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '600' }}>
                    {u.role}
                  </span>
                </td>
                <td style={{ padding: '10px' }}>
                  {editingId === u.id ? (
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <select
                        value={newRole}
                        onChange={e => setNewRole(e.target.value)}
                        style={{ padding: '4px 8px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '12px' }}>
                        <option value="">Odaberi rolu</option>
                        {VALID_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                      <button onClick={() => handleRoleChange(u.id)}
                        style={{ padding: '4px 10px', background: '#1a5491', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                        Spremi
                      </button>
                      <button onClick={() => setEditingId(null)}
                        style={{ padding: '4px 10px', background: '#f4f6f9', color: '#333', border: '1px solid #ddd', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                        Odustani
                      </button>
                    </div>
                  ) : (
                    <button onClick={() => { setEditingId(u.id); setNewRole(u.role) }}
                      style={{ padding: '4px 10px', background: '#f4f6f9', color: '#333', border: '1px solid #ddd', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
                      Promijeni rolu
                    </button>
                  )}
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