import { useState, useEffect } from 'react'
<<<<<<< HEAD
=======
import { api } from '../../api.js'
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458

function AlertsPanel() {
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

<<<<<<< HEAD
  const token = localStorage.getItem('token')
  const role = localStorage.getItem('role')

  useEffect(() => {
    fetch('http://localhost:3000/api/alerts/unresolved', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setAlerts(data.alerts || [])
        setLoading(false)
      })
      .catch(() => {
        setError('Greška pri učitavanju alarma')
        setLoading(false)
      })
=======
  const role = localStorage.getItem('role')

  useEffect(() => {
    api.get('/api/alerts/unresolved')
      .then(data => { setAlerts(data.alerts || []); setLoading(false) })
      .catch(() => { setError('Greška pri učitavanju alarma'); setLoading(false) })
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
  }, [])

  const handleResolve = async (id) => {
    try {
<<<<<<< HEAD
      const res = await fetch(`http://localhost:3000/api/alerts/${id}/resolve`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (res.ok) {
        setAlerts(prev => prev.filter(a => a.alert_id !== id))
      }
=======
      await api.put(`/api/alerts/${id}/resolve`)
      setAlerts(prev => prev.filter(a => a.alert_id !== id))
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
    } catch {
      alert('Greška pri rješavanju alarma')
    }
  }

  const levelStyle = (level) => {
    const styles = {
      critical: { background: '#fdecea', color: '#c0392b', label: 'KRITIČNO' },
      high: { background: '#fff3e0', color: '#e67e22', label: 'VISOKO' },
      medium: { background: '#fffde7', color: '#f39c12', label: 'SREDNJE' },
      low: { background: '#e8f5e9', color: '#27ae60', label: 'NISKO' },
    }
    return styles[level] || styles.low
  }

  if (loading) return <div style={{ padding: '20px' }}>Učitavanje...</div>
  if (error) return <div style={{ padding: '20px', color: '#c0392b' }}>{error}</div>

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1a5491', marginBottom: '20px' }}>
        Aktivni alarmi
      </h2>

      {alerts.length === 0 && (
        <div style={{ background: 'white', borderRadius: '8px', padding: '40px', textAlign: 'center', color: '#888', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
          Nema aktivnih alarma ✅
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {alerts.map(a => {
          const style = levelStyle(a.alert_level)
          return (
            <div key={a.alert_id} style={{ background: style.background, borderRadius: '8px', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <span style={{ background: style.color, color: 'white', padding: '3px 10px', borderRadius: '4px', fontSize: '11px', fontWeight: '700', minWidth: '70px', textAlign: 'center' }}>
                  {style.label}
                </span>
                <div>
                  <div style={{ fontWeight: '600', fontSize: '13px', color: '#2c3e50' }}>
                    {a.stations?.station_name} — {a.pollutants?.name}
                  </div>
                  <div style={{ fontSize: '12px', color: '#666', marginTop: '2px' }}>{a.message}</div>
                  <div style={{ fontSize: '11px', color: '#999', marginTop: '2px' }}>
                    {new Date(a.created_at).toLocaleString()}
                  </div>
                </div>
              </div>
              {(role === 'admin' || role === 'data_admin') && (
                <button
                  onClick={() => handleResolve(a.alert_id)}
                  style={{ padding: '6px 14px', background: '#1a5491', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  Riješi ✓
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default AlertsPanel