import { useState, useEffect } from 'react'
import { NETWORKS } from '../data/stations.js'
import { getAQIInfo } from '../utils/eaqi.js'
import { api } from '../api.js'
import './Page.css'
import './Mreze.css'

const STATUS_LABELS = {
  active:      { label: 'Aktivna',    color: '#27ae60' },
  inactive:    { label: 'Neaktivna',  color: '#e74c3c' },
  maintenance: { label: 'Održavanje', color: '#f39c12' },
}

const TYPE_LABELS = {
  kantonalna:   'Kantonalna',
  lokalna:      'Lokalna',
  industrijska: 'Industrijska',
}

const POLLUTANT_MAP = { 'PM2.5': 'pm25', 'PM10': 'pm10', 'NO2': 'no2', 'O3': 'o3', 'SO2': 'so2', 'CO': 'co' }

function Mreze() {
  const [selectedNetwork, setSelectedNetwork] = useState(null)
  const [stations, setStations]               = useState([])
  const [loading, setLoading]                 = useState(true)
  const [error, setError]                     = useState(null)

  useEffect(() => {
    Promise.all([
      api.get('/api/public/stations'),
      api.get('/api/public/latest-readings'),
    ])
      .then(([stationsData, readingsData]) => {
        const mapped = stationsData.stations.map(s => {
          const sr = readingsData.readings.filter(r => r.station_id === s.station_id)
          const pollutants = {}
          sr.forEach(r => {
            const key = POLLUTANT_MAP[r.pollutants?.name]
            if (key) pollutants[key] = parseFloat(r.value)
          })
          return {
            id: s.station_id,
            name: s.station_name,
            zone: s.city,
            lat: parseFloat(s.latitude),
            lng: parseFloat(s.longitude),
            status: s.status,
            ...pollutants,
          }
        })
        setStations(mapped)
      })
      .catch(() => setError('Nije moguće učitati podatke sa servera.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Mreže mjernih stanica</h1>
        <p className="page-subtitle">
          Pregled mjernih mreža i stanica na području Zeničko-dobojskog kantona.
        </p>
      </div>

      <div className="network-cards">
        {NETWORKS.map((net) => {
          const isSelected = selectedNetwork === net.id
          return (
            <div
              key={net.id}
              className={`network-card ${isSelected ? 'network-card--active' : ''}`}
              onClick={() => setSelectedNetwork(isSelected ? null : net.id)}
            >
              <div className="network-card-header">
                <span className="network-abbr">{net.abbr}</span>
                <span className={`network-type network-type--${net.type}`}>
                  {TYPE_LABELS[net.type]}
                </span>
              </div>
              <div className="network-name">{net.name}</div>
              <div className="network-meta">
                <span>Upravitelj: {net.manager}</span>
                <span>{net.contact}</span>
              </div>
              <div className="network-count">{stations.length} postaja</div>
            </div>
          )
        })}
      </div>

      {loading && <p className="loading-msg">Učitavanje podataka…</p>}
      {error   && <p className="error-msg">{error}</p>}

      {!loading && !error && (
        <div className="table-wrapper">
          <div className="table-toolbar">
            <span className="table-title">
              {selectedNetwork
                ? `Postaje — ${NETWORKS.find(n => n.id === selectedNetwork)?.name}`
                : 'Sve mjerne postaje'}
            </span>
            {selectedNetwork && (
              <button className="clear-btn" onClick={() => setSelectedNetwork(null)}>
                Prikaži sve
              </button>
            )}
          </div>
          <table className="stations-table">
            <thead>
              <tr>
                <th>Naziv postaje</th>
                <th>Grad</th>
                <th>Status</th>
                <th>EAQI</th>
                <th>PM10</th>
                <th>PM2.5</th>
                <th>NO₂</th>
                <th>SO₂</th>
                <th>Koordinate</th>
              </tr>
            </thead>
            <tbody>
              {stations.map(s => {
                const aqi    = getAQIInfo(s)
                const status = STATUS_LABELS[s.status] ?? STATUS_LABELS.inactive
                return (
                  <tr key={s.id} className="station-row">
                    <td><strong>{s.name}</strong></td>
                    <td>{s.zone}</td>
                    <td>
                      <span className="status-dot" style={{ background: status.color }} />
                      {status.label}
                    </td>
                    <td>
                      <span className="aqi-badge" style={{ background: aqi.color, color: aqi.textColor }}>
                        {aqi.label}
                      </span>
                    </td>
                    <td>{s.pm10 != null ? `${s.pm10} µg/m³` : '—'}</td>
                    <td>{s.pm25 != null ? `${s.pm25} µg/m³` : '—'}</td>
                    <td>{s.no2  != null ? `${s.no2}  µg/m³` : '—'}</td>
                    <td>{s.so2  != null ? `${s.so2}  µg/m³` : '—'}</td>
                    <td className="coords">{s.lat.toFixed(4)}, {s.lng.toFixed(4)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default Mreze
