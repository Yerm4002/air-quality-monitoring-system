import { useState, useMemo } from 'react'
import { STATIONS } from '../data/stations.js'
import './Page.css'
import './Podaci.css'

const POLLUTANTS = [
  { key: 'pm10', label: 'PM10',  unit: 'µg/m³', limit: 50   },
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³', limit: 25   },
  { key: 'no2',  label: 'NO₂',   unit: 'µg/m³', limit: 200  },
  { key: 'o3',   label: 'O₃',    unit: 'µg/m³', limit: 100  },
  { key: 'so2',  label: 'SO₂',   unit: 'µg/m³', limit: 350  },
  { key: 'co',   label: 'CO',    unit: 'mg/m³',  limit: 10   },
]

function seededRand(seed) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

function generateRows(stationId, pollutantKey, limit) {
  return Array.from({ length: 24 }, (_, i) => {
    const date = new Date(Date.now() - (23 - i) * 60 * 60 * 1000)
    const base = STATIONS.find(s => s.id === stationId)?.[pollutantKey] ?? 20
    const value = Math.max(0, parseFloat((base * (0.5 + seededRand(stationId * 31 + i * 7) * 1.2)).toFixed(2)))
    return {
      time: date.toLocaleString('bs-BA', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
      value,
      exceeds: value > limit,
      status: seededRand(stationId + i) > 0.15 ? 'accepted' : 'pending',
    }
  })
}

function Podaci() {
  const [stationId, setStationId]     = useState(1)
  const [pollutantKey, setPollutant]  = useState('pm10')
  const [dataType, setDataType]       = useState('hourly')

  const pollutant = POLLUTANTS.find(p => p.key === pollutantKey)
  const rows = useMemo(
    () => generateRows(stationId, pollutantKey, pollutant.limit),
    [stationId, pollutantKey]
  )

  const valid   = rows.filter(r => r.status === 'accepted')
  const avg     = (valid.reduce((s, r) => s + r.value, 0) / (valid.length || 1)).toFixed(2)
  const min     = Math.min(...valid.map(r => r.value)).toFixed(2)
  const max     = Math.max(...valid.map(r => r.value)).toFixed(2)
  const pctValid = ((valid.length / rows.length) * 100).toFixed(0)
  const exceeds = rows.filter(r => r.exceeds).length

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Pregled mjernih podataka</h1>
        <p className="page-subtitle">
          Pretraživanje izmjerenih koncentracija po postaji, onečišćujućoj tvari i vremenskom periodu.
        </p>
      </div>

      <div className="controls-bar">
        <div className="control-group">
          <label>Mjerna postaja:</label>
          <select value={stationId} onChange={e => setStationId(Number(e.target.value))}>
            {STATIONS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="control-group">
          <label>Onečišćujuća tvar:</label>
          <select value={pollutantKey} onChange={e => setPollutant(e.target.value)}>
            {POLLUTANTS.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
          </select>
        </div>
        <div className="control-group">
          <label>Tip podataka:</label>
          <select value={dataType} onChange={e => setDataType(e.target.value)}>
            <option value="hourly">Satni</option>
            <option value="daily">Dnevni</option>
            <option value="monthly">Mjesečni</option>
          </select>
        </div>
        <button className="export-btn">Export u Excel</button>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <span className="stat-label">Srednja vrijednost</span>
          <span className="stat-value">{avg} <small>{pollutant.unit}</small></span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Minimum</span>
          <span className="stat-value">{min} <small>{pollutant.unit}</small></span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Maksimum</span>
          <span className="stat-value">{max} <small>{pollutant.unit}</small></span>
        </div>
        <div className="stat-card">
          <span className="stat-label">% valjanih rezultata</span>
          <span className="stat-value">{pctValid}%</span>
        </div>
        <div className={`stat-card ${exceeds > 0 ? 'stat-card--warn' : ''}`}>
          <span className="stat-label">Prekoračenja granice</span>
          <span className="stat-value">{exceeds} / {rows.length}</span>
          <span className="stat-limit">Granica: {pollutant.limit} {pollutant.unit}</span>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="stations-table">
          <thead>
            <tr>
              <th>Datum i vrijeme</th>
              <th>{pollutant.label} ({pollutant.unit})</th>
              <th>Granična vrijednost</th>
              <th>Status validacije</th>
              <th>Prekoračenje</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className={`station-row ${row.exceeds ? 'row--exceeds' : ''}`}>
                <td>{row.time}</td>
                <td><strong>{row.value}</strong></td>
                <td>{pollutant.limit} {pollutant.unit}</td>
                <td>
                  <span className={`validation-badge validation-badge--${row.status}`}>
                    {row.status === 'accepted' ? 'Prihvaćeno' : 'Na čekanju'}
                  </span>
                </td>
                <td>{row.exceeds ? <span className="exceed-flag">⚠ DA</span> : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default Podaci
