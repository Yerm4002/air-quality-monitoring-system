<<<<<<< HEAD
import { useState, useMemo } from 'react'
import { STATIONS } from '../data/stations.js'
=======
import { useState, useEffect } from 'react'
import { api } from '../api.js'
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
import './Page.css'
import './Podaci.css'

const POLLUTANTS = [
<<<<<<< HEAD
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
=======
  { key: 'pm10', label: 'PM10',  unit: 'µg/m³', limit: 50,  apiName: 'PM10'  },
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³', limit: 25,  apiName: 'PM2.5' },
  { key: 'no2',  label: 'NO₂',   unit: 'µg/m³', limit: 200, apiName: 'NO2'   },
  { key: 'o3',   label: 'O₃',    unit: 'µg/m³', limit: 100, apiName: 'O3'    },
  { key: 'so2',  label: 'SO₂',   unit: 'µg/m³', limit: 350, apiName: 'SO2'   },
  { key: 'co',   label: 'CO',    unit: 'mg/m³',  limit: 10,  apiName: 'CO'    },
]

function Podaci() {
  const [stations, setStations]             = useState([])
  const [stationId, setStationId]           = useState(null)
  const [pollutantKey, setPollutant]        = useState('pm10')
  const [dataType, setDataType]             = useState('hourly')
  const [rows, setRows]                     = useState([])
  const [loadingStations, setLoadingStations] = useState(true)
  const [loadingData, setLoadingData]       = useState(false)
  const [error, setError]                   = useState(null)

  useEffect(() => {
    api.get('/api/public/stations')
      .then(data => {
        setStations(data.stations)
        if (data.stations.length > 0) setStationId(data.stations[0].station_id)
      })
      .catch(() => setError('Nije moguće učitati listu postaja.'))
      .finally(() => setLoadingStations(false))
  }, [])

  useEffect(() => {
    if (!stationId) return
    const pollutant = POLLUTANTS.find(p => p.key === pollutantKey)
    setLoadingData(true)
    setError(null)
    api.get(`/api/public/measurements/${stationId}`)
      .then(data => {
        const filtered = data.measurements.filter(m => m.pollutants?.name === pollutant.apiName)
        setRows(filtered.map(m => ({
          time: new Date(m.timestamp).toLocaleString('bs-BA', {
            day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
          }),
          value: parseFloat(parseFloat(m.value).toFixed(2)),
          exceeds: parseFloat(m.value) > pollutant.limit,
        })))
      })
      .catch(() => setError('Nije moguće učitati mjerenja.'))
      .finally(() => setLoadingData(false))
  }, [stationId, pollutantKey])

  const pollutant = POLLUTANTS.find(p => p.key === pollutantKey)
  const avg     = rows.length ? (rows.reduce((s, r) => s + r.value, 0) / rows.length).toFixed(2) : '—'
  const min     = rows.length ? Math.min(...rows.map(r => r.value)).toFixed(2) : '—'
  const max     = rows.length ? Math.max(...rows.map(r => r.value)).toFixed(2) : '—'
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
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
<<<<<<< HEAD
          <select value={stationId} onChange={e => setStationId(Number(e.target.value))}>
            {STATIONS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
=======
          <select value={stationId ?? ''} onChange={e => setStationId(Number(e.target.value))} disabled={loadingStations}>
            {stations.map(s => <option key={s.station_id} value={s.station_id}>{s.station_name}</option>)}
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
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

<<<<<<< HEAD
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
=======
      {error && <p className="error-msg">{error}</p>}

      <div className="stats-row">
        <div className="stat-card">
          <span className="stat-label">Srednja vrijednost</span>
          <span className="stat-value">{avg}{rows.length ? <small> {pollutant.unit}</small> : ''}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Minimum</span>
          <span className="stat-value">{min}{rows.length ? <small> {pollutant.unit}</small> : ''}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Maksimum</span>
          <span className="stat-value">{max}{rows.length ? <small> {pollutant.unit}</small> : ''}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Broj mjerenja</span>
          <span className="stat-value">{rows.length}</span>
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
        </div>
        <div className={`stat-card ${exceeds > 0 ? 'stat-card--warn' : ''}`}>
          <span className="stat-label">Prekoračenja granice</span>
          <span className="stat-value">{exceeds} / {rows.length}</span>
          <span className="stat-limit">Granica: {pollutant.limit} {pollutant.unit}</span>
        </div>
      </div>

      <div className="table-wrapper">
<<<<<<< HEAD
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
=======
        {loadingData ? (
          <p className="loading-msg">Učitavanje mjerenja…</p>
        ) : (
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
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '1rem' }}>
                    Nema podataka za odabrane parametre.
                  </td>
                </tr>
              ) : rows.map((row, i) => (
                <tr key={i} className={`station-row ${row.exceeds ? 'row--exceeds' : ''}`}>
                  <td>{row.time}</td>
                  <td><strong>{row.value}</strong></td>
                  <td>{pollutant.limit} {pollutant.unit}</td>
                  <td><span className="validation-badge validation-badge--accepted">Prihvaćeno</span></td>
                  <td>{row.exceeds ? <span className="exceed-flag">⚠ DA</span> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
      </div>
    </div>
  )
}

export default Podaci
