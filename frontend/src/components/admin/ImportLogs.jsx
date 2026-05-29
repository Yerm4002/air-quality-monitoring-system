import { useState, useEffect } from 'react'
import { api } from '../../api.js'

function ImportLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [filterStation, setFilterStation] = useState('all')
  const [filterDate, setFilterDate] = useState('')
  const itemsPerPage = 10

  useEffect(() => {
    api.get('/api/import-logs')
      .then(data => { setLogs(data.logs || []); setLoading(false) })
      .catch(() => { setError('Greška pri učitavanju logova'); setLoading(false) })
  }, [])

  const stations = ['all', ...new Set(logs.map(l => l.stations?.station_name).filter(Boolean))]

  const filtered = logs.filter(log => {
    const matchStation = filterStation === 'all' || log.stations?.station_name === filterStation
    const matchDate = !filterDate || (log.run_at ?? '').startsWith(filterDate)
    return matchStation && matchDate
  })

  const totalPages = Math.ceil(filtered.length / itemsPerPage)
  const displayed = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
  const successCount = filtered.filter(l => l.status === 'success').length
  const errorCount = filtered.filter(l => l.status !== 'success').length

  if (loading) return <div style={{ padding: '20px' }}>Učitavanje...</div>
  if (error) return <div style={{ padding: '20px', color: '#c0392b' }}>{error}</div>

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1a5491', marginBottom: '4px' }}>
        Import logovi
      </h2>
      <p style={{ fontSize: '13px', color: '#666', marginBottom: '16px' }}>
       Pregled automatskih uvoza mjernih podataka sa stanica. Kolektor radi svakih 5 minuta i upisuje nova mjerenja u bazu. Prikazuje se posljednjih 100 zapisa.
      </p>

      {/* Summary */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
        <div style={{ background: 'white', borderRadius: '8px', padding: '12px 20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', textAlign: 'center' }}>
          <div style={{ fontSize: '11px', color: '#888' }}>UKUPNO</div>
          <div style={{ fontSize: '22px', fontWeight: '700', color: '#1a5491' }}>{filtered.length}</div>
        </div>
        <div style={{ background: 'white', borderRadius: '8px', padding: '12px 20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', textAlign: 'center' }}>
          <div style={{ fontSize: '11px', color: '#155724' }}>USPJEŠNO</div>
          <div style={{ fontSize: '22px', fontWeight: '700', color: '#155724' }}>{successCount}</div>
        </div>
        <div style={{ background: 'white', borderRadius: '8px', padding: '12px 20px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', textAlign: 'center' }}>
          <div style={{ fontSize: '11px', color: '#c0392b' }}>GREŠKE</div>
          <div style={{ fontSize: '22px', fontWeight: '700', color: '#c0392b' }}>{errorCount}</div>
        </div>
      </div>

{/* Filteri */}
<div style={{ background: 'white', borderRadius: '8px', padding: '16px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', display: 'flex', gap: '16px', alignItems: 'flex-end' }}>
  <div>
    <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Postaja</label>
    <select value={filterStation} onChange={e => { setFilterStation(e.target.value); setCurrentPage(1) }}
      style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
      <option value="all">Sve postaje</option>
      {stations.filter(s => s !== 'all').map(s => <option key={s} value={s}>{s}</option>)}
    </select>
  </div>
  <div>
  <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>
    Datum <span style={{ fontWeight: '400', color: '#aaa' }}>(opciono)</span>
  </label>
  <div style={{ display: 'flex', gap: '6px' }}>
    <select
      value={filterDate.split('-')[0] || ''}
      onChange={e => { setFilterDate(e.target.value || ''); setCurrentPage(1) }}
      style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
      <option value="">Godina</option>
      {[...new Set(logs.map(l => (l.run_at ?? '').slice(0,4)).filter(Boolean))].sort().reverse().map(y => (
        <option key={y} value={y}>{y}</option>
      ))}
    </select>
    <select
      value={filterDate.split('-')[1] || ''}
      onChange={e => {
        const y = filterDate.split('-')[0] || ''
        setFilterDate(y && e.target.value ? `${y}-${e.target.value}` : y)
        setCurrentPage(1)
      }}
      style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
      <option value="">Mjesec</option>
      {['01','02','03','04','05','06','07','08','09','10','11','12'].map((m,i) => (
        <option key={m} value={m}>{['Jan','Feb','Mar','Apr','Maj','Jun','Jul','Aug','Sep','Okt','Nov','Dec'][i]}</option>
      ))}
    </select>
    <select
      value={filterDate.split('-')[2] || ''}
      onChange={e => {
        const [y,m] = filterDate.split('-')
        setFilterDate(y && m && e.target.value ? `${y}-${m}-${e.target.value}` : filterDate.slice(0,7) || '')
        setCurrentPage(1)
      }}
      style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
      <option value="">Dan</option>
      {Array.from({length: 31}, (_, i) => String(i+1).padStart(2,'0')).map(d => (
        <option key={d} value={d}>{d}</option>
      ))}
    </select>
  </div>
</div>
  {(filterStation !== 'all' || filterDate) && (
    <button onClick={() => { setFilterStation('all'); setFilterDate(''); setCurrentPage(1) }}
      style={{ padding: '6px 12px', background: '#f0f4f8', border: '1px solid #ddd', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
      ✕ Resetuj filtere
    </button>
  )}
</div>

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
            {displayed.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign: 'center', color: '#888', padding: '20px' }}>Nema logova za odabrane filtere</td></tr>
            ) : displayed.map((log, i) => (
              <tr key={i} style={{ borderBottom: '1px solid #f0f0f0' }}>
                <td style={{ padding: '10px', fontWeight: '600' }}>{log.stations?.station_name ?? '—'}</td>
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

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '16px', alignItems: 'center' }}>
            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
              style={{ padding: '6px 12px', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer', opacity: currentPage === 1 ? 0.5 : 1 }}>
              ← Prethodna
            </button>
            <span style={{ fontSize: '12px', color: '#666' }}>{currentPage} / {totalPages}</span>
            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
              style={{ padding: '6px 12px', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer', opacity: currentPage === totalPages ? 0.5 : 1 }}>
              Sljedeća →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default ImportLogs