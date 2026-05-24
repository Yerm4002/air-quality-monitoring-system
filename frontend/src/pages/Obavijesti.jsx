import { useState, useEffect } from 'react'
import { api } from '../api.js'
import './Page.css'
import './Obavijesti.css'

const LEVEL_INFO = {
  critical: { label: 'Kritično', color: '#7d2181', bg: '#f5e6ff', order: 0 },
  high:     { label: 'Visoko',   color: '#960032', bg: '#ffe6ec', order: 1 },
  medium:   { label: 'Srednje',  color: '#f39c12', bg: '#fff8e6', order: 2 },
  low:      { label: 'Nisko',    color: '#27ae60', bg: '#e6f9ee', order: 3 },
}

const LEVEL_ORDER = { critical: 0, high: 1, medium: 2, low: 3 }

const FILTER_ADVISORY = {
  high: {
    icon: '⚠',
    title: 'Visoko zagađenje zraka — preporučuju se zaštitne mjere',
    color: '#6a0020', bg: '#fff0f4', border: '#960032',
    tips: [
      'Nosite zaštitnu masku (FFP2 ili N95) pri boravku na otvorenom.',
      'Ograničite boravak na otvorenom — samo nužni izlasci.',
      'Djeca, stariji i trudnice trebaju ostati u zatvorenom prostoru.',
      'Zatvorite prozore i vrata kako biste smanjili ulazak zagađenog zraka.',
      'Izbjegavajte intenzivnu fizičku aktivnost na otvorenom.',
    ],
  },
  critical: {
    icon: '🚨',
    title: 'Kritično zagađenje zraka — hitno upozorenje',
    color: '#4a0060', bg: '#f5e6ff', border: '#7d2181',
    tips: [
      'OSTANITE KOD KUĆE — izbjegavajte svaki boravak na otvorenom.',
      'Zatvorite sve prozore, vrata i ventilacijske otvore.',
      'U slučaju nužde nosite FFP2 ili N95 masku.',
      'Pratite simptome: otežano disanje, bol u grudima, kašalj.',
      'U hitnom slučaju nazovite hitnu pomoć (124).',
    ],
  },
}

function groupByDate(alerts) {
  const today     = new Date().toDateString()
  const yesterday = new Date(Date.now() - 86400000).toDateString()
  const groups    = {}
  for (const a of alerts) {
    const ds = new Date(a.created_at).toDateString()
    const key = ds === today ? 'Danas'
              : ds === yesterday ? 'Jučer'
              : new Date(a.created_at).toLocaleDateString('bs-BA', { day: '2-digit', month: '2-digit', year: 'numeric' })
    if (!groups[key]) groups[key] = []
    groups[key].push(a)
  }
  return groups
}

function Obavijesti() {
  const [alerts, setAlerts]     = useState([])
  const [stations, setStations] = useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)

  const [filter,          setFilter]          = useState('all')
  const [filterStation,   setFilterStation]   = useState('all')
  const [filterPollutant, setFilterPollutant] = useState('all')
  const [filterLevel,     setFilterLevel]     = useState('all')
  const [sortBy,          setSortBy]          = useState('newest')

  const [showSubForm, setShowSubForm] = useState(false)
  const [subEmail,    setSubEmail]    = useState('')
  const [subStation,  setSubStation]  = useState('all')
  const [subLevel,    setSubLevel]    = useState('all')
  const [subLoading,  setSubLoading]  = useState(false)
  const [subMsg,      setSubMsg]      = useState(null)

  useEffect(() => {
    Promise.all([
      api.get('/api/public/alerts'),
      api.get('/api/public/stations'),
    ])
      .then(([alertData, stationData]) => {
        setAlerts(alertData.alerts)
        setStations(stationData.stations)
      })
      .catch(() => setError('Nije moguće učitati obavijesti sa servera.'))
      .finally(() => setLoading(false))
  }, [])

  const pollutants = [...new Set(alerts.map(a => a.pollutants?.name).filter(Boolean))].sort()

  let visible = alerts.filter(a => {
    if (filter === 'active'   &&  a.is_resolved) return false
    if (filter === 'resolved' && !a.is_resolved) return false
    if (filterStation   !== 'all' && a.stations?.station_name !== filterStation)  return false
    if (filterPollutant !== 'all' && a.pollutants?.name       !== filterPollutant) return false
    if (filterLevel     !== 'all' && a.alert_level            !== filterLevel)     return false
    return true
  })

  if (sortBy === 'newest') {
    visible = [...visible].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  } else if (sortBy === 'oldest') {
    visible = [...visible].sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  } else if (sortBy === 'severity') {
    visible = [...visible].sort(
      (a, b) => (LEVEL_ORDER[a.alert_level] ?? 99) - (LEVEL_ORDER[b.alert_level] ?? 99)
    )
  }

  const today         = new Date().toDateString()
  const criticalCount = alerts.filter(a => a.alert_level === 'critical' && !a.is_resolved).length
  const highCount     = alerts.filter(a => a.alert_level === 'high'     && !a.is_resolved).length
  const activeCount   = alerts.filter(a => !a.is_resolved).length
  const resolvedToday = alerts.filter(a => a.is_resolved && new Date(a.created_at).toDateString() === today).length

  const grouped = groupByDate(visible)

  // Worst active alert level among currently visible alerts
  const activeVisible = visible.filter(a => !a.is_resolved)
  const worstStationLevel = activeVisible.find(a => a.alert_level === 'critical') ? 'critical'
    : activeVisible.find(a => a.alert_level === 'high') ? 'high'
    : null

  const handleSubscribe = async (e) => {
    e.preventDefault()
    setSubLoading(true)
    setSubMsg(null)
    try {
      await api.post('/api/public/subscribe', {
        email:        subEmail,
        station_name: subStation === 'all' ? null : subStation,
        min_level:    subLevel   === 'all' ? null : subLevel,
      })
      setSubMsg({ ok: true, text: 'Uspješno ste se pretplatili na obavijesti!' })
      setSubEmail('')
    } catch (err) {
      setSubMsg({ ok: false, text: err.message || 'Greška pri pretplati. Pokušajte ponovo.' })
    } finally {
      setSubLoading(false)
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Obavijesti i upozorenja</h1>
        <p className="page-subtitle">
          Prekoračenja graničnih vrijednosti, prekidi rada postaja i statusne obavijesti.
        </p>
      </div>

      {!loading && !error && (
        <div className="alerts-stats">
          <div className="stat-pill stat-pill--critical">
            <span className="stat-pill-val">{criticalCount}</span>
            <span className="stat-pill-lbl">Kritičnih</span>
          </div>
          <div className="stat-pill stat-pill--high">
            <span className="stat-pill-val">{highCount}</span>
            <span className="stat-pill-lbl">Visokih</span>
          </div>
          <div className="stat-pill stat-pill--active">
            <span className="stat-pill-val">{activeCount}</span>
            <span className="stat-pill-lbl">Aktivnih ukupno</span>
          </div>
          <div className="stat-pill stat-pill--resolved">
            <span className="stat-pill-val">{resolvedToday}</span>
            <span className="stat-pill-lbl">Riješenih danas</span>
          </div>
        </div>
      )}

      <div className="controls-bar">
        <div className="control-group">
          <label>Status:</label>
          <select value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">Sve</option>
            <option value="active">Aktivne</option>
            <option value="resolved">Riješene</option>
          </select>
        </div>
        <div className="control-group">
          <label>Postaja:</label>
          <select value={filterStation} onChange={e => setFilterStation(e.target.value)}>
            <option value="all">Sve postaje</option>
            {stations.map(s => (
              <option key={s.station_id} value={s.station_name}>{s.station_name}</option>
            ))}
          </select>
        </div>
        <div className="control-group">
          <label>Zagađivač:</label>
          <select value={filterPollutant} onChange={e => setFilterPollutant(e.target.value)}>
            <option value="all">Svi</option>
            {pollutants.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="control-group">
          <label>Nivo:</label>
          <select value={filterLevel} onChange={e => setFilterLevel(e.target.value)}>
            <option value="all">Svi nivoi</option>
            <option value="critical">Kritično</option>
            <option value="high">Visoko</option>
            <option value="medium">Srednje</option>
            <option value="low">Nisko</option>
          </select>
        </div>
        <div className="control-group">
          <label>Sortiranje:</label>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="newest">Najnovije</option>
            <option value="oldest">Najstarije</option>
            <option value="severity">Po ozbiljnosti</option>
          </select>
        </div>
        {!loading && !error && (
          <span className="alert-count">
            Prikazano: <strong>{visible.length}</strong>
          </span>
        )}
        <button
          className="subscribe-toggle-btn"
          onClick={() => { setShowSubForm(v => !v); setSubMsg(null) }}
        >
          {showSubForm ? '✕ Zatvori' : '✉ Pretplati se'}
        </button>
      </div>

      {showSubForm && (
        <div className="subscribe-box">
          <h3 className="subscribe-title">Pretplata na email obavijesti</h3>
          <p className="subscribe-desc">
            Primajte email kada sistem generira novo upozorenje za odabranu postaju i nivo alarma.
          </p>
          <form className="subscribe-form" onSubmit={handleSubscribe}>
            <div className="control-group">
              <label>Email:</label>
              <input
                type="email"
                placeholder="vasa@email.ba"
                value={subEmail}
                onChange={e => setSubEmail(e.target.value)}
                required
                className="sub-input"
              />
            </div>
            <div className="control-group">
              <label>Postaja:</label>
              <select value={subStation} onChange={e => setSubStation(e.target.value)}>
                <option value="all">Sve postaje</option>
                {stations.map(s => (
                  <option key={s.station_id} value={s.station_name}>{s.station_name}</option>
                ))}
              </select>
            </div>
            <div className="control-group">
              <label>Min. nivo:</label>
              <select value={subLevel} onChange={e => setSubLevel(e.target.value)}>
                <option value="all">Svi nivoi</option>
                <option value="high">Visoko i kritično</option>
                <option value="critical">Samo kritično</option>
              </select>
            </div>
            <button type="submit" className="export-btn" disabled={subLoading}>
              {subLoading ? 'Slanje…' : 'Pretplati se'}
            </button>
          </form>
          {subMsg && (
            <p className={subMsg.ok ? 'sub-success' : 'error-msg'} style={{ marginTop: '10px' }}>
              {subMsg.text}
            </p>
          )}
        </div>
      )}

      {worstStationLevel && (() => {
        const adv = FILTER_ADVISORY[worstStationLevel]
        return (
          <div className="filter-advisory" style={{ background: adv.bg, borderColor: adv.border }}>
            <div className="filter-advisory-header">
              <span className="filter-advisory-icon">{adv.icon}</span>
              <div>
                <div className="filter-advisory-title" style={{ color: adv.color }}>{adv.title}</div>
                <div className="filter-advisory-station" style={{ color: adv.color }}>
                  Postaja: <strong>{filterStation}</strong>
                </div>
              </div>
            </div>
            <ul className="filter-advisory-tips">
              {adv.tips.map((tip, i) => (
                <li key={i} style={{ color: adv.color }}>{tip}</li>
              ))}
            </ul>
          </div>
        )
      })()}

      {loading && <p className="loading-msg">Učitavanje obavijesti…</p>}
      {error   && <p className="error-msg">{error}</p>}

      {!loading && !error && (
        <div className="alerts-grouped">
          {Object.keys(grouped).length === 0 && (
            <div className="empty-state">Nema obavijesti za odabrane filtere.</div>
          )}
          {Object.entries(grouped).map(([dateLabel, items]) => (
            <div key={dateLabel} className="alert-day-group">
              <div className="alert-day-header">
                <span className="alert-day-label">{dateLabel}</span>
                <span className="alert-day-count">
                  {items.length} {items.length === 1 ? 'obavijest' : 'obavijesti'}
                </span>
              </div>
              {items.map(alert => {
                const info      = LEVEL_INFO[alert.alert_level] ?? LEVEL_INFO.medium
                const station   = alert.stations?.station_name ?? '—'
                const pollutant = alert.pollutants?.name ?? null
                const time      = new Date(alert.created_at).toLocaleString('bs-BA', {
                  hour: '2-digit', minute: '2-digit',
                })
                return (
                  <div
                    key={alert.alert_id}
                    className={`alert-card ${alert.is_resolved ? 'alert-card--resolved' : ''}`}
                    style={{ borderLeftColor: info.color }}
                  >
                    <div className="alert-header">
                      <span className="alert-badge" style={{ background: info.bg, color: info.color }}>
                        {info.label}
                      </span>
                      <span className="alert-station">{station}</span>
                      {pollutant && <span className="alert-pollutant">{pollutant}</span>}
                      <span className="alert-date">{time}</span>
                      {alert.is_resolved && <span className="alert-resolved-tag">Riješeno</span>}
                    </div>
                    <p className="alert-message">{alert.message}</p>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Obavijesti
