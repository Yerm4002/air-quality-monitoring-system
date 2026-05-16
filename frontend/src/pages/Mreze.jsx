<<<<<<< HEAD
import { useState } from 'react'
import { STATIONS, NETWORKS } from '../data/stations.js'
import { getAQIInfo } from '../utils/eaqi.js'
=======
import { useState, useEffect } from 'react'
import { NETWORKS, STATION_INFO, LIMITS } from '../data/stations.js'
import { getAQIInfo } from '../utils/eaqi.js'
import { api } from '../api.js'
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
import './Page.css'
import './Mreze.css'

const STATUS_LABELS = {
<<<<<<< HEAD
  active:      { label: 'Aktivna',     color: '#27ae60' },
  inactive:    { label: 'Neaktivna',   color: '#e74c3c' },
  maintenance: { label: 'Održavanje',  color: '#f39c12' },
=======
  active:      { label: 'Aktivna',    color: '#27ae60' },
  inactive:    { label: 'Neaktivna',  color: '#e74c3c' },
  maintenance: { label: 'Održavanje', color: '#f39c12' },
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
}

const TYPE_LABELS = {
  kantonalna:   'Kantonalna',
  lokalna:      'Lokalna',
  industrijska: 'Industrijska',
}

<<<<<<< HEAD
function Mreze() {
  const [selectedNetwork, setSelectedNetwork] = useState(null)

  const networkStations = selectedNetwork
    ? STATIONS.filter((s) => s.networkId === selectedNetwork)
    : STATIONS
=======
const POLLUTANT_MAP = {
  'PM2.5': 'pm25', 'PM10': 'pm10', 'NO2': 'no2',
  'O3': 'o3', 'SO2': 'so2', 'CO': 'co',
}

const COLS = [
  { key: 'pm10', label: 'PM10',  unit: 'µg/m³' },
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³' },
  { key: 'no2',  label: 'NO₂',   unit: 'µg/m³' },
  { key: 'so2',  label: 'SO₂',   unit: 'µg/m³' },
  { key: 'o3',   label: 'O₃',    unit: 'µg/m³' },
  { key: 'co',   label: 'CO',    unit: 'mg/m³'  },
]

function stationInfo(name) {
  return STATION_INFO[name] ?? { networkId: null, type: '—' }
}

function ValueCell({ val, limitKey }) {
  if (val == null) return <td className="val-cell">—</td>
  const limit = LIMITS[limitKey]?.value
  const pct   = limit ? val / limit : 0
  const color = pct >= 1 ? '#c0392b' : pct >= 0.75 ? '#e67e22' : '#27ae60'
  return (
    <td className="val-cell">
      <span style={{ color, fontWeight: pct >= 1 ? '700' : '400' }}>
        {val}
      </span>
      {pct >= 1 && <span className="exceed-flag"> ⚠</span>}
    </td>
  )
}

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
          const info = stationInfo(s.station_name)
          return {
            id:        s.station_id,
            name:      s.station_name,
            zone:      s.city,
            lat:       parseFloat(s.latitude),
            lng:       parseFloat(s.longitude),
            status:    s.status,
            networkId: info.networkId,
            type:      info.type,
            ...pollutants,
          }
        })
        setStations(mapped)
      })
      .catch(() => setError('Nije moguće učitati podatke sa servera.'))
      .finally(() => setLoading(false))
  }, [])

  const networkCount = (netId) => stations.filter(s => s.networkId === netId).length

  const visible = selectedNetwork
    ? stations.filter(s => s.networkId === selectedNetwork)
    : stations
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458

  return (
    <div className="page">
      <div className="page-header">
<<<<<<< HEAD
        <h1 className="page-title">Mreže mjernih postaja</h1>
        <p className="page-subtitle">
          Pregled mjernih mreža i postaja na području Zeničko-dobojskog kantona.
=======
        <h1 className="page-title">Mreže mjernih stanica</h1>
        <p className="page-subtitle">
          Pregled mjernih mreža i stanica na području Zeničko-dobojskog kantona.
          Granične vrijednosti prema Pravilniku o graničnim vrijednostima zagađujućih materija u zraku
          (Sl. novine FBiH 1/12, EU Direktiva 2008/50/EC).
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
        </p>
      </div>

      <div className="network-cards">
        {NETWORKS.map((net) => {
<<<<<<< HEAD
          const count = STATIONS.filter((s) => s.networkId === net.id).length
          const isSelected = selectedNetwork === net.id
=======
          const isSelected = selectedNetwork === net.id
          const count = networkCount(net.id)
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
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
<<<<<<< HEAD
              </div>
              <div className="network-count">{count} postaja</div>
=======
                <span className="network-legal">{net.legal}</span>
              </div>
              <div className="network-count">{count} postaj{count === 1 ? 'a' : count < 5 ? 'e' : 'a'}</div>
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
            </div>
          )
        })}
      </div>

<<<<<<< HEAD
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
              <th>Mreža</th>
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
            {networkStations.map((s) => {
              const aqi = getAQIInfo(s)
              const status = STATUS_LABELS[s.status] ?? STATUS_LABELS.inactive
              const net = NETWORKS.find(n => n.id === s.networkId)
              return (
                <tr key={s.id} className="station-row">
                  <td><strong>{s.name}</strong></td>
                  <td>{s.zone}</td>
                  <td>{net?.abbr}</td>
                  <td>
                    <span className="status-dot" style={{ background: status.color }} />
                    {status.label}
                  </td>
                  <td>
                    <span className="aqi-badge" style={{ background: aqi.color, color: aqi.textColor }}>
                      {aqi.label}
                    </span>
                  </td>
                  <td>{s.pm10} µg/m³</td>
                  <td>{s.pm25} µg/m³</td>
                  <td>{s.no2} µg/m³</td>
                  <td>{s.so2} µg/m³</td>
                  <td className="coords">{s.lat.toFixed(4)}, {s.lng.toFixed(4)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
=======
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
                <th rowSpan={2}>Naziv postaje</th>
                <th rowSpan={2}>Grad</th>
                <th rowSpan={2}>Tip</th>
                <th rowSpan={2}>Status</th>
                <th rowSpan={2}>EAQI</th>
                {COLS.map(c => (
                  <th key={c.key}>{c.label}<br /><span className="unit-sub">{c.unit}</span></th>
                ))}
                <th rowSpan={2}>Koordinate</th>
              </tr>
              <tr className="limit-row">
                {COLS.map(c => (
                  <td key={c.key} className="limit-cell">
                    GV: {LIMITS[c.key].value} {LIMITS[c.key].unit}
                    <br />
                    <span className="limit-ref">{LIMITS[c.key].ref}</span>
                  </td>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td colSpan={7 + COLS.length} style={{ textAlign: 'center', padding: '24px', color: '#888' }}>
                    Nema postaja u ovoj mreži.
                  </td>
                </tr>
              )}
              {visible.map(s => {
                const aqi    = getAQIInfo(s)
                const status = STATUS_LABELS[s.status] ?? STATUS_LABELS.inactive
                return (
                  <tr key={s.id} className="station-row">
                    <td><strong>{s.name}</strong></td>
                    <td>{s.zone}</td>
                    <td><span className="type-badge">{s.type}</span></td>
                    <td>
                      <span className="status-dot" style={{ background: status.color }} />
                      {status.label}
                    </td>
                    <td>
                      <span className="aqi-badge" style={{ background: aqi.color, color: aqi.textColor }}>
                        {aqi.label}
                      </span>
                    </td>
                    {COLS.map(c => <ValueCell key={c.key} val={s[c.key] ?? null} limitKey={c.key} />)}
                    <td className="coords">{s.lat.toFixed(4)}, {s.lng.toFixed(4)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          <div className="pravilnik-note">
            Granične vrijednosti (GV) i ciljne vrijednosti (CV) prema Pravilniku o graničnim vrijednostima zagađujućih materija u zraku
            (Sl. novine FBiH, br. 1/12). ⚠ označava prekoračenje granične vrijednosti.
          </div>
        </div>
      )}
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
    </div>
  )
}

export default Mreze
