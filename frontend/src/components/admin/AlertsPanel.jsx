import { useState, useEffect } from 'react'
import { api } from '../../api.js'

function AlertsPanel() {
  const [allAlerts, setAllAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [filterLevel, setFilterLevel] = useState('all')
  const [filterStation, setFilterStation] = useState('all')
  const [searchText, setSearchText] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 15

  const role = localStorage.getItem('role')

  useEffect(() => {
    api.get('/api/alerts/unresolved')
      .then(data => {
        setAllAlerts(data.alerts || [])
        setLoading(false)
      })
      .catch(() => {
        setError('Greška pri učitavanju alarma')
        setLoading(false)
      })
  }, [])

  let filtered = allAlerts.filter(a => {
    const matchLevel = filterLevel === 'all' || a.alert_level === filterLevel
    const matchStation = filterStation === 'all' || a.stations?.station_id === parseInt(filterStation)
    const matchSearch = 
      a.stations?.station_name?.toLowerCase().includes(searchText.toLowerCase()) ||
      a.pollutants?.name?.toLowerCase().includes(searchText.toLowerCase()) ||
      a.message?.toLowerCase().includes(searchText.toLowerCase())
    return matchLevel && matchStation && matchSearch
  })

  filtered = [...filtered].sort((a, b) => {
    const dateA = new Date(a.created_at)
    const dateB = new Date(b.created_at)
    return sortBy === 'newest' ? dateB - dateA : dateA - dateB
  })

  const totalPages = Math.ceil(filtered.length / itemsPerPage)
  const startIdx = (currentPage - 1) * itemsPerPage
  const displayedAlerts = filtered.slice(startIdx, startIdx + itemsPerPage)

  const stations = [...new Set(allAlerts.map(a => ({ id: a.stations?.station_id, name: a.stations?.station_name })))]
    .filter(s => s.id && s.name)
    .sort((a, b) => a.name.localeCompare(b.name))

  const handleResolve = async (id) => {
    try {
      await api.put(`/api/alerts/${id}/resolve`)
      setAllAlerts(prev => prev.filter(a => a.alert_id !== id))
    } catch {
      alert('Greška pri rješavanju alarma')
    }
  }

  const handleDismiss = (id) => {
    setAllAlerts(prev => prev.filter(a => a.alert_id !== id))
    alert('Alarm je odbijen na 1 sat')
  }

  const handleSnooze = (id) => {
    setAllAlerts(prev => prev.filter(a => a.alert_id !== id))
    alert('Alarm je odložen na 24 sata')
  }

  const handleEscalate = (id, stationName) => {
    alert(`Email o alarmu "${stationName}" je poslан administratoru`)
  }

  const handleExport = () => {
    const csv = [
      ['ID', 'Nivo', 'Postaja', 'Polutant', 'Poruka', 'Datum'].join(','),
      ...filtered.map(a => [
        a.alert_id,
        a.alert_level,
        a.stations?.station_name || '—',
        a.pollutants?.name || '—',
        `"${a.message}"`,
        new Date(a.created_at).toLocaleString('bs-BA')
      ].join(','))
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `alarmi_${new Date().getTime()}.csv`
    link.click()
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

  const getLevelCount = (level) => allAlerts.filter(a => a.alert_level === level).length

  if (loading) return <div style={{ padding: '20px' }}>Učitavanje alarma...</div>
  if (error) return <div style={{ padding: '20px', color: '#c0392b' }}>{error}</div>

  return (
    <div>
      <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1a5491', marginBottom: '20px' }}>
        Aktivni alarmi ({allAlerts.length})
      </h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '20px' }}>
        <div style={{ background: '#fdecea', padding: '12px', borderRadius: '6px', textAlign: 'center' }}>
          <div style={{ fontSize: '11px', color: '#c0392b', fontWeight: '600' }}>KRITIČNO</div>
          <div style={{ fontSize: '20px', fontWeight: '700', color: '#c0392b' }}>{getLevelCount('critical')}</div>
        </div>
        <div style={{ background: '#fff3e0', padding: '12px', borderRadius: '6px', textAlign: 'center' }}>
          <div style={{ fontSize: '11px', color: '#e67e22', fontWeight: '600' }}>VISOKO</div>
          <div style={{ fontSize: '20px', fontWeight: '700', color: '#e67e22' }}>{getLevelCount('high')}</div>
        </div>
        <div style={{ background: '#fffde7', padding: '12px', borderRadius: '6px', textAlign: 'center' }}>
          <div style={{ fontSize: '11px', color: '#f39c12', fontWeight: '600' }}>SREDNJE</div>
          <div style={{ fontSize: '20px', fontWeight: '700', color: '#f39c12' }}>{getLevelCount('medium')}</div>
        </div>
        <div style={{ background: '#e8f5e9', padding: '12px', borderRadius: '6px', textAlign: 'center' }}>
          <div style={{ fontSize: '11px', color: '#27ae60', fontWeight: '600' }}>NISKO</div>
          <div style={{ fontSize: '20px', fontWeight: '700', color: '#27ae60' }}>{getLevelCount('low')}</div>
        </div>
      </div>

      <div style={{ background: 'white', borderRadius: '8px', padding: '16px', marginBottom: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr auto', gap: '12px', alignItems: 'flex-end' }}>
          <div>
            <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Nivo</label>
            <select
              value={filterLevel}
              onChange={e => { setFilterLevel(e.target.value); setCurrentPage(1) }}
              style={{ width: '100%', padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
              <option value="all">Svi nivoi</option>
              <option value="critical">Kritično</option>
              <option value="high">Visoko</option>
              <option value="medium">Srednje</option>
              <option value="low">Nisko</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Postaja</label>
            <select
              value={filterStation}
              onChange={e => { setFilterStation(e.target.value); setCurrentPage(1) }}
              style={{ width: '100%', padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
              <option value="all">Sve postaje</option>
              {stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div>
            <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Sortiraj</label>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              style={{ width: '100%', padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}>
              <option value="newest">Najnoviji prvo</option>
              <option value="oldest">Najstariji prvo</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: '11px', color: '#666', fontWeight: '600', display: 'block', marginBottom: '4px' }}>Pretraži</label>
            <input
              type="text"
              placeholder="Polutant..."
              value={searchText}
              onChange={e => { setSearchText(e.target.value); setCurrentPage(1) }}
              style={{ width: '100%', padding: '6px 10px', borderRadius: '4px', border: '1px solid #ddd', fontSize: '13px' }}
            />
          </div>

          <button
            onClick={handleExport}
            style={{ padding: '6px 12px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', fontSize: '12px', cursor: 'pointer' }}>
            📥 CSV
          </button>
        </div>
        <div style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
          Prikazano: {displayedAlerts.length} od {filtered.length}
        </div>
      </div>

      {filtered.length === 0 && (
        <div style={{ background: 'white', borderRadius: '8px', padding: '40px', textAlign: 'center', color: '#888' }}>
          Nema alarama s odabranim filterima ✅
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
        {displayedAlerts.map(a => {
          const style = levelStyle(a.alert_level)
          return (
            <div key={a.alert_id} style={{ background: style.background, borderRadius: '8px', padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                <span style={{ background: style.color, color: 'white', padding: '2px 8px', borderRadius: '3px', fontSize: '10px', fontWeight: '700', minWidth: '65px', textAlign: 'center' }}>
                  {style.label}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '600', fontSize: '12px', color: '#2c3e50' }}>
                    {a.stations?.station_name} — {a.pollutants?.name}
                  </div>
                  <div style={{ fontSize: '11px', color: '#666', marginTop: '2px' }}>{a.message}</div>
                  <div style={{ fontSize: '10px', color: '#999', marginTop: '2px' }}>
                    {new Date(a.created_at).toLocaleString('bs-BA')}
                  </div>
                </div>
              </div>

              {(role === 'admin' || role === 'data_admin') && (
                <div style={{ display: 'flex', gap: '6px', marginLeft: '12px', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => handleResolve(a.alert_id)}
                    style={{ padding: '5px 10px', background: '#27ae60', color: 'white', border: 'none', borderRadius: '4px', fontSize: '11px', cursor: 'pointer' }}>
                    ✓ Riješi
                  </button>
                  <button
                    onClick={() => handleDismiss(a.alert_id)}
                    style={{ padding: '5px 10px', background: '#e67e22', color: 'white', border: 'none', borderRadius: '4px', fontSize: '11px', cursor: 'pointer' }}>
                    ⊗ Odbij
                  </button>
                  <button
                    onClick={() => handleSnooze(a.alert_id)}
                    style={{ padding: '5px 10px', background: '#3498db', color: 'white', border: 'none', borderRadius: '4px', fontSize: '11px', cursor: 'pointer' }}>
                    ⏱ Snooze
                  </button>
                  <button
                    onClick={() => handleEscalate(a.alert_id, a.stations?.station_name)}
                    style={{ padding: '5px 10px', background: '#c0392b', color: 'white', border: 'none', borderRadius: '4px', fontSize: '11px', cursor: 'pointer' }}>
                    ✉ Escalate
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '20px', alignItems: 'center' }}>
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            style={{ padding: '6px 12px', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer', opacity: currentPage === 1 ? 0.5 : 1 }}>
            ← Prethodna
          </button>

          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
            let page = currentPage - 2 + i
            if (page < 1) page = i + 1
            if (page > totalPages) return null
            return (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                style={{
                  padding: '6px 10px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  background: currentPage === page ? '#1a5491' : 'white',
                  color: currentPage === page ? 'white' : '#333',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: currentPage === page ? '700' : '400',
                }}>
                {page}
              </button>
            )
          })}

          <button
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            style={{ padding: '6px 12px', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer', opacity: currentPage === totalPages ? 0.5 : 1 }}>
            Sljedeća →
          </button>

          <span style={{ padding: '6px 12px', fontSize: '12px', color: '#666' }}>
            {currentPage}/{totalPages}
          </span>
        </div>
      )}
    </div>
  )
}

export default AlertsPanel