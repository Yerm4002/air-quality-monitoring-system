import { useState, useEffect } from 'react'
import { api } from '../../api.js'

function ImportLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/api/import-logs')
      .then(data => { setLogs(data.logs || []); setLoading(false) })
      .catch(() => { setError('Greška pri učitavanju logova'); setLoading(false) })
  }, [])

  if (loading) return <div style={{ padding: '20px' }}>Učitavanje...</div>
  if (error) return <div style={{ padding: '20px', color: '#c0392b' }}>{error}</div>

  return (
    <div>
      
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1a5491', marginBottom: '20px' }}>
        Import logovi
      </h2>
      <div style={{ background: 'white', borderRadius: '8px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#f4f6f9' }}>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Postaja</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Datum i vrijeme</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Redova upisano</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Status</th>
              <th style={{ padding: '10px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Greška</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', color: '#888', padding: '20px' }}>Nema logova</td></tr>
            ) : logs.map(log => (
              <tr key={log.log_id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                <td style={{ padding: '10px' }}>{log.stations?.station_name ?? '—'}</td>
                <td style={{ padding: '10px' }}>{new Date(log.run_at).toLocaleString('bs-BA')}</td>
                <td style={{ padding: '10px' }}>{log.rows_inserted}</td>
                <td style={{ padding: '10px' }}>
                  <span style={{
                    padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '600',
                    background: log.status === 'success' ? '#d4edda' : '#fdecea',
                    color: log.status === 'success' ? '#155724' : '#c0392b'
                  }}>
                    {log.status === 'success' ? 'Uspješno' : 'Greška'}
                  </span>
                </td>
                <td style={{ padding: '10px', color: '#c0392b', fontSize: '12px' }}>
                  {log.error_message ?? '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ImportLogs