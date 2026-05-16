import { useState, useEffect } from 'react'
<<<<<<< HEAD
=======
import { api } from '../../api.js'
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458

function StationManagement() {
  const [stations, setStations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
<<<<<<< HEAD
    fetch('http://localhost:3000/api/stations')
      .then(res => res.json())
      .then(data => {
        setStations(data.stations)
        setLoading(false)
      })
      .catch(err => {
        setError('Greška pri učitavanju postaja')
        setLoading(false)
      })
=======
    api.get('/api/stations')
      .then(data => { setStations(data.stations); setLoading(false) })
      .catch(() => { setError('Greška pri učitavanju postaja'); setLoading(false) })
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
  }, [])

  if (loading) return <div style={{ padding: '20px' }}>Učitavanje...</div>
  if (error) return <div style={{ padding: '20px', color: '#c0392b' }}>{error}</div>

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1a5491', marginBottom: '20px' }}>
        Upravljanje postajama
      </h2>
      <div style={{ background: 'white', borderRadius: '8px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f4f6f9' }}>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>ID</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Naziv</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Grad</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Latitude</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Longitude</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {stations.map(s => (
              <tr key={s.station_id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                <td style={{ padding: '10px' }}>{s.station_id}</td>
                <td style={{ padding: '10px', fontWeight: '600' }}>{s.station_name}</td>
                <td style={{ padding: '10px' }}>{s.city}</td>
                <td style={{ padding: '10px' }}>{s.latitude}</td>
                <td style={{ padding: '10px' }}>{s.longitude}</td>
                <td style={{ padding: '10px' }}>
                  <span style={{
                    padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '600',
                    background: s.status === 'active' ? '#d4edda' : s.status === 'maintenance' ? '#fff3cd' : '#fdecea',
                    color: s.status === 'active' ? '#155724' : s.status === 'maintenance' ? '#856404' : '#c0392b'
                  }}>
                    {s.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default StationManagement