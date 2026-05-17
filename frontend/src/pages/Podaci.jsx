import { useState, useEffect } from 'react'
import { api } from '../api.js'
import './Page.css'
import './Podaci.css'

const POLLUTANTS = [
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
          <select value={stationId ?? ''} onChange={e => setStationId(Number(e.target.value))} disabled={loadingStations}>
            {stations.map(s => <option key={s.station_id} value={s.station_id}>{s.station_name}</option>)}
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
        </div>
        <div className={`stat-card ${exceeds > 0 ? 'stat-card--warn' : ''}`}>
          <span className="stat-label">Prekoračenja granice</span>
          <span className="stat-value">{exceeds} / {rows.length}</span>
          <span className="stat-limit">Granica: {pollutant.limit} {pollutant.unit}</span>
        </div>
      </div>

      <div className="table-wrapper">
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
      </div>
    </div>
  )
}

export default Podaci
