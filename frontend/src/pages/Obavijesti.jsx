<<<<<<< HEAD
import { useState } from 'react'
import './Page.css'
import './Obavijesti.css'

const ALERTS = [
  { id: 1,  station: 'Zenica - BH Steel', pollutant: 'SO₂',  level: 'critical', message: 'Prekoračena granična vrijednost SO₂ (145 µg/m³ > 350 µg/m³ satni prag). Automatsko obavještavanje aktivirano.', date: '2026-04-28 14:00', resolved: false },
  { id: 2,  station: 'Kakanj - TE Kakanj', pollutant: 'PM10', level: 'high',     message: 'Povišena koncentracija PM10 (98 µg/m³). Blizu prekoračenja dnevne granične vrijednosti od 50 µg/m³.', date: '2026-04-28 12:00', resolved: false },
  { id: 3,  station: 'Zenica - Centar',    pollutant: 'PM2.5',level: 'high',     message: 'Prekoračen prag upozorenja za PM2.5 (42 µg/m³). Preporučuje se oprez za osjetljive skupine.', date: '2026-04-28 10:00', resolved: false },
  { id: 4,  station: 'Žepče',              pollutant: '—',    level: 'medium',   message: 'Mjerna postaja Žepče trenutno u postupku tehničkog održavanja. Podaci nisu dostupni.', date: '2026-04-27 08:00', resolved: false },
  { id: 5,  station: 'Visoko',             pollutant: '—',    level: 'medium',   message: 'Prekid prijenosa podataka s postaje Visoko. Tehničar obaviješten.', date: '2026-04-26 16:30', resolved: true  },
  { id: 6,  station: 'Kakanj - Centar',    pollutant: 'SO₂',  level: 'low',      message: 'Blago povišenje koncentracije SO₂ (52 µg/m³). Situacija se prati.', date: '2026-04-25 09:00', resolved: true  },
]

const LEVEL_INFO = {
  critical: { label: 'Kritično',   color: '#7d2181', bg: '#f5e6ff' },
  high:     { label: 'Visoko',     color: '#960032', bg: '#ffe6ec' },
  medium:   { label: 'Srednje',    color: '#f39c12', bg: '#fff8e6' },
  low:      { label: 'Nisko',      color: '#27ae60', bg: '#e6f9ee' },
}

function Obavijesti() {
  const [filter, setFilter] = useState('all')

  const visible = ALERTS.filter(a => {
    if (filter === 'active')   return !a.resolved
    if (filter === 'resolved') return a.resolved
    return true
  })

=======
import { useState, useEffect } from 'react'
import { api } from '../api.js'
import './Page.css'
import './Obavijesti.css'

const LEVEL_INFO = {
  critical: { label: 'Kritično', color: '#7d2181', bg: '#f5e6ff' },
  high:     { label: 'Visoko',   color: '#960032', bg: '#ffe6ec' },
  medium:   { label: 'Srednje',  color: '#f39c12', bg: '#fff8e6' },
  low:      { label: 'Nisko',    color: '#27ae60', bg: '#e6f9ee' },
}

function Obavijesti() {
  const [alerts, setAlerts]   = useState([])
  const [filter, setFilter]   = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    api.get('/api/public/alerts')
      .then(data => setAlerts(data.alerts))
      .catch(() => setError('Nije moguće učitati obavijesti sa servera.'))
      .finally(() => setLoading(false))
  }, [])

  const visible = alerts.filter(a => {
    if (filter === 'active')   return !a.is_resolved
    if (filter === 'resolved') return a.is_resolved
    return true
  })

  const activeCount = alerts.filter(a => !a.is_resolved).length

>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Obavijesti i upozorenja</h1>
        <p className="page-subtitle">
          Prekoračenja graničnih vrijednosti, prekidi rada postaja i statusne obavijesti.
        </p>
      </div>

      <div className="controls-bar">
        <div className="control-group">
          <label>Prikaz:</label>
          <select value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">Sve obavijesti</option>
            <option value="active">Aktivne</option>
            <option value="resolved">Riješene</option>
          </select>
        </div>
<<<<<<< HEAD
        <span className="alert-count">
          Aktivnih upozorenja: <strong>{ALERTS.filter(a => !a.resolved).length}</strong>
        </span>
      </div>

      <div className="alerts-list">
        {visible.map(alert => {
          const info = LEVEL_INFO[alert.level]
          return (
            <div key={alert.id} className={`alert-card ${alert.resolved ? 'alert-card--resolved' : ''}`}
              style={{ borderLeftColor: info.color }}>
              <div className="alert-header">
                <span className="alert-badge" style={{ background: info.bg, color: info.color }}>
                  {info.label}
                </span>
                <span className="alert-station">{alert.station}</span>
                {alert.pollutant !== '—' && (
                  <span className="alert-pollutant">{alert.pollutant}</span>
                )}
                <span className="alert-date">{alert.date}</span>
                {alert.resolved && <span className="alert-resolved-tag">Riješeno</span>}
              </div>
              <p className="alert-message">{alert.message}</p>
            </div>
          )
        })}
        {visible.length === 0 && (
          <div className="empty-state">Nema obavijesti za odabrani filter.</div>
        )}
      </div>
=======
        {!loading && !error && (
          <span className="alert-count">
            Aktivnih upozorenja: <strong>{activeCount}</strong>
          </span>
        )}
      </div>

      {loading && <p className="loading-msg">Učitavanje obavijesti…</p>}
      {error   && <p className="error-msg">{error}</p>}

      {!loading && !error && (
        <div className="alerts-list">
          {visible.map(alert => {
            const info    = LEVEL_INFO[alert.alert_level] ?? LEVEL_INFO.medium
            const station = alert.stations?.station_name ?? '—'
            const pollutant = alert.pollutants?.name ?? '—'
            const date    = new Date(alert.created_at).toLocaleString('bs-BA', {
              day: '2-digit', month: '2-digit', year: 'numeric',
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
                  {pollutant !== '—' && (
                    <span className="alert-pollutant">{pollutant}</span>
                  )}
                  <span className="alert-date">{date}</span>
                  {alert.is_resolved && <span className="alert-resolved-tag">Riješeno</span>}
                </div>
                <p className="alert-message">{alert.message}</p>
              </div>
            )
          })}
          {visible.length === 0 && (
            <div className="empty-state">Nema obavijesti za odabrani filter.</div>
          )}
        </div>
      )}
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
    </div>
  )
}

export default Obavijesti
