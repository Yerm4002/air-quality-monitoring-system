import { useState, useEffect } from 'react'
import { api } from '../../api.js'

function AlertsPanel({ onGoToValidation }) {
  const [allAlerts, setAllAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filterLevel, setFilterLevel] = useState('all')
  const [filterStation, setFilterStation] = useState('all')
  const [filterPollutant, setFilterPollutant] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 15
  const role = localStorage.getItem('role')
  const [bulkLoading, setBulkLoading] = useState(false)

  useEffect(() => {
    Promise.all([
      api.get('/api/alerts/unresolved'),
      api.get('/api/stations')
    ]).then(([alertsData, stationsData]) => {
      const stationMap = Object.fromEntries(
        (stationsData.stations || []).map(s => [s.station_id, s.station_name])
      )
      const alerts = (alertsData.alerts || []).map(a => ({
        ...a,
        stations: {
          station_id: a.station_id,
          station_name: stationMap[a.station_id] || '—'
        }
      }))
      setAllAlerts(alerts)
      setLoading(false)
    }).catch(() => { setError('Greška pri učitavanju'); setLoading(false) })
  }, [])

  const stations = [...new Map(allAlerts.map(a => [a.stations?.station_id, { id: a.stations?.station_id, name: a.stations?.station_name }])).values()]
    .filter(s => s.id && s.name).sort((a, b) => a.name.localeCompare(b.name))

  const pollutants = [...new Set(allAlerts.map(a => a.pollutants?.name).filter(Boolean))].sort()

  let filtered = allAlerts.filter(a => {
    const matchLevel    = filterLevel    === 'all' || a.alert_level === filterLevel
    const matchStation  = filterStation  === 'all' || String(a.stations?.station_id) === String(filterStation)
    const matchPollutant = filterPollutant === 'all' || a.pollutants?.name === filterPollutant
    return matchLevel && matchStation && matchPollutant
  })

  const handleBulkResolve = async () => {
    if (!window.confirm(`Potvrditi svih ${filtered.length} prikazanih upozorenja?`)) return
    setBulkLoading(true)
    for (const a of filtered) {
      await api.put(`/api/alerts/${a.alert_id}/resolve`).catch(() => {})
    }
    setAllAlerts(prev => prev.filter(a => !filtered.find(f => f.alert_id === a.alert_id)))
    setBulkLoading(false)
  }

  filtered = [...filtered].sort((a, b) =>
    sortBy === 'newest'
      ? new Date(b.created_at) - new Date(a.created_at)
      : new Date(a.created_at) - new Date(b.created_at)
  )

  const totalPages = Math.ceil(filtered.length / itemsPerPage)
  const displayed  = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  const handleResolve = async (id) => {
    try {
      await api.put(`/api/alerts/${id}/resolve`)
      setAllAlerts(prev => prev.filter(a => a.alert_id !== id))
    } catch { alert('Greška pri potvrđivanju upozorenja') }
  }

  const handleExport = () => {
    const csv = [
      ['ID', 'Nivo', 'Stanica', 'Zagađivač', 'Poruka', 'Datum'].join(','),
      ...filtered.map(a => [
        a.alert_id, a.alert_level,
        a.stations?.station_name || '—',
        a.pollutants?.name || '—',
        `"${a.message}"`,
        new Date(a.created_at).toLocaleString('bs-BA')
      ].join(','))
    ].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `upozorenja_${new Date().toISOString().slice(0,10)}.csv`
    link.click()
  }

  const levelStyle = (level) => ({
    critical: { background: '#fdecea', color: '#c0392b', label: 'KRITIČNO'  },
    high:     { background: '#fff3e0', color: '#e67e22', label: 'VISOKO'    },
    medium:   { background: '#fffde7', color: '#f39c12', label: 'SREDNJE'   },
    low:      { background: '#e8f5e9', color: '#27ae60', label: 'NISKO'     },
  }[level] || { background: '#e8f5e9', color: '#27ae60', label: 'NISKO' })

  const getLevelCount = (level) => allAlerts.filter(a => a.alert_level === level).length

  if (loading) return <div style={{ padding: '20px' }}>Učitavanje upozorenja...</div>
  if (error)   return <div style={{ padding: '20px', color: '#c0392b' }}>{error}</div>

  return (
    <div>
      <h2 style={{ fontSize: '15px', fontWeight: '500', color: '#1a5491', marginBottom: '4px' }}>
        Aktivna upozorenja ({allAlerts.length})
      </h2>
      <p style={{ fontSize: '13px', color: '#666', marginBottom: '16px' }}>
        Pregled nerazriješenih upozorenja sa mjernih stanica. Kliknite "Idi na validaciju" da pregledate mjerenje koje je uzrokovalo upozorenje.
      </p>

      {/* Summary kartice */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '20px' }}>
        {[['critical','#fdecea','#c0392b','KRITIČNO'],['high','#fff3e0','#e67e22','VISOKO'],['medium','#fffde7','#f39c12','SREDNJE'],['low','#e8f5e9','#27ae60','NISKO']].map(([level, bg, color, label]) => (
          <div key={level} onClick={() => { setFilterLevel(filterLevel === level ? 'all' : level); setCurrentPage(1) }}
            style={{ background: bg, padding: '12px', borderRadius: '6px', textAlign: 'center', cursor: 'pointer', border: filterLevel === level ? `2px solid ${color}` : '2px solid transparent' }}
            onMouseEnter={e => e.currentTarget.style.filter = 'brightness(0.92)'}
            onMouseLeave={e => e.currentTarget.style.filter = 'brightness(1)'}>
            <div style={{ fontSize: '11px', color, fontWeight: '600' }}>{label}</div>
            <div style={{ fontSize: '20px', fontWeight: '700', color }}>{getLevelCount(level)}</div>
          </div>
        ))}
      </div>

      {/* Filteri */}
      <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: '8px' }}>
        <div>
          <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Stanica</label>
          <select value={filterStation} onChange={e => { setFilterStation(e.target.value); setCurrentPage(1) }}
            style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
            <option value="all">Sve stanice</option>
            {stations.map(s => <option key={s.id} value={String(s.id)}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Zagađivač</label>
          <select value={filterPollutant} onChange={e => { setFilterPollutant(e.target.value); setCurrentPage(1) }}
            style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
            <option value="all">Svi zagađivači</option>
            {pollutants.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Sortiraj</label>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)}
            style={{ padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
            <option value="newest">Najnovije prvo</option>
            <option value="oldest">Najstarije prvo</option>
          </select>
        </div>
        <div style={{ display: 'flex', gap: '8px', marginLeft: 'auto' }}>
          <button onClick={handleExport}
            style={{ padding: '6px 12px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
            📥 CSV
          </button>
          {(role === 'admin' || role === 'data_admin') && (
            <button onClick={handleBulkResolve} disabled={bulkLoading}
              style={{ padding: '6px 12px', background: bulkLoading ? '#95a5a6' : '#1a5491', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
              {bulkLoading ? 'Potvrđujem...' : '✓ Potvrdi sve'}
            </button>
          )}
        </div>
      </div>
      <div style={{ fontSize: '12px', color: '#666', marginBottom: '12px' }}>
        Prikazano: {displayed.length} od {filtered.length}
      </div>

      {/* Lista upozorenja */}
      {filtered.length === 0 ? (
        <div style={{ background: 'white', borderRadius: '8px', padding: '40px', textAlign: 'center', color: '#888' }}>
          Nema upozorenja s odabranim filterima ✅
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
          {displayed.map(a => {
            const style = levelStyle(a.alert_level)
            return (
              <div key={a.alert_id} style={{ background: style.background, borderRadius: '8px', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderLeft: `4px solid ${style.color}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                  <span style={{ background: style.color, color: 'white', padding: '2px 8px', borderRadius: '3px', fontSize: '10px', fontWeight: '700', minWidth: '65px', textAlign: 'center' }}>
                    {style.label}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '600', fontSize: '13px', color: '#2c3e50' }}>
                      {a.stations?.station_name} — {a.pollutants?.name}
                    </div>
                    <div style={{ fontSize: '11px', color: '#666', marginTop: '2px' }}>{a.message?.replace(/\d+\.\d{3,}/g, n => parseFloat(n).toFixed(2))}</div>
                    <div style={{ fontSize: '10px', color: '#999', marginTop: '2px' }}>
                      {new Date(a.created_at).toLocaleString('bs-BA')}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '6px', marginLeft: '12px', flexWrap: 'wrap' }}>
                  {onGoToValidation && (
                    <button
                      onClick={() => onGoToValidation(a.stations?.station_name, a.pollutants?.name)}
                      style={{ padding: '5px 12px', background: '#8e44ad', color: 'white', border: 'none', borderRadius: '4px', fontSize: '11px', cursor: 'pointer' }}>
                      🔍 Idi na validaciju
                    </button>
                  )}
                  {(role === 'admin' || role === 'data_admin') && (
                    <button onClick={() => handleResolve(a.alert_id)}
                      style={{ padding: '5px 12px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', fontSize: '11px', cursor: 'pointer' }}>
                      ✓ Potvrdi
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Paginacija */}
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
  )
}

export default AlertsPanel
